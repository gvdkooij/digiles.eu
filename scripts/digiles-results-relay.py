#!/usr/bin/env python3
"""Private Digiles relay. Run through the systemd service, not the webserver."""
import collections
import grp
import http.server
import json
import os
import re
import socketserver
import ssl
import stat
import time
import urllib.parse
import urllib.request
import uuid

SOCKET = "/run/digiles-results/relay.sock"
CONFIG = os.path.join(os.environ["CREDENTIALS_DIRECTORY"], "microsoft365.json")
REGISTRY = "/run/digiles-exercise-registry/exercises.json"
with open(CONFIG, encoding="utf-8") as handle:
    config = json.load(handle)

url = config.get("webhookUrl", "")
try:
    parsed = urllib.parse.urlsplit(url)
    host = parsed.hostname or ""
    valid_url = (
        parsed.scheme == "https" and
        host.endswith((".api.powerplatform.com", ".logic.azure.com")) and
        parsed.port in (None, 443) and not parsed.username and
        not parsed.password and not parsed.fragment and bool(parsed.path and parsed.query)
    )
except ValueError:
    valid_url = False

enabled = config.get("enabled") is True and valid_url

def registered_exercises():
    """Reload only the nonsecret deployment registry, fail closed on invalid files."""
    try:
        fd = os.open(REGISTRY, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        with os.fdopen(fd, "rb") as handle:
            info = os.fstat(handle.fileno())
            if not stat.S_ISREG(info.st_mode) or info.st_uid != 0 or info.st_mode & 0o022:
                return set()
            raw = handle.read(32769)
        if len(raw) > 32768:
            return set()
        manifest = json.loads(raw)
        ids = manifest.get("exerciseIds", []) if isinstance(manifest, dict) else []
        if not isinstance(ids, list) or not ids or any(
            not isinstance(item, str) or not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,63}", item)
            for item in ids
        ):
            return set()
        return set(ids)
    except (OSError, ValueError, UnicodeError):
        return set()

recent = collections.OrderedDict()
requests = collections.deque()

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

opener = urllib.request.build_opener(
    urllib.request.ProxyHandler({}), NoRedirect(),
    urllib.request.HTTPSHandler(context=ssl.create_default_context())
)

def validate(d):
    if not isinstance(d, dict) or set(d) != {
        "exerciseId", "attemptId", "studentNumberLast4", "laptopNumber", "score", "maxScore",
        "mistakes", "durationSeconds"
    }:
        return False
    if not isinstance(d["exerciseId"], str) or d["exerciseId"] not in registered_exercises():
        return False
    try:
        if str(uuid.UUID(d["attemptId"])) != d["attemptId"]:
            return False
    except (ValueError, TypeError, AttributeError):
        return False
    if not isinstance(d["studentNumberLast4"], str) or not re.fullmatch(r"[0-9]{4}", d["studentNumberLast4"]):
        return False
    if type(d["laptopNumber"]) is not int or not 1 <= d["laptopNumber"] <= 9999:
        return False
    if any(type(d[k]) is not int for k in ("score", "maxScore", "mistakes", "durationSeconds")):
        return False
    return (0 <= d["score"] <= d["maxScore"] <= 100000 and
            0 <= d["mistakes"] <= 100000 and 0 <= d["durationSeconds"] <= 86400)

class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass
    def setup(self):
        super().setup()
        self.connection.settimeout(3)
    def reply(self, status):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", "2")
        self.end_headers()
        self.wfile.write(b"{}")
    def do_GET(self):
        self.reply(405)
    def do_POST(self):
        if self.path != "/results":
            return self.reply(403)
        if not enabled:
            return self.reply(503)
        try:
            n = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return self.reply(400)
        if not 2 <= n <= 4096:
            return self.reply(413)
        try:
            d = json.loads(self.rfile.read(n))
        except (ValueError, UnicodeError, OSError):
            return self.reply(400)
        if not validate(d):
            return self.reply(400)
        now = time.monotonic()
        while requests and now - requests[0] > 60:
            requests.popleft()
        while recent and now - next(iter(recent.values())) > 600:
            recent.popitem(last=False)
        if d["attemptId"] in recent:
            return self.reply(202)
        if len(requests) >= 60:
            return self.reply(429)
        requests.append(now)
        d["receivedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        card = {"type":"message", "attachments":[{
            "contentType":"application/vnd.microsoft.card.adaptive",
            "contentUrl":None, "content":{"type":"AdaptiveCard", "version":"1.2",
            "body":[{"type":"TextBlock", "text":json.dumps(d, ensure_ascii=True)}]}
        }]}
        try:
            request = urllib.request.Request(url, data=json.dumps(card).encode(),
                        headers={"Content-Type":"application/json"}, method="POST")
            with opener.open(request, timeout=7) as response:
                if not 200 <= response.status < 300:
                    return self.reply(502)
        except Exception:
            # Never log the exception: it may contain a private webhook URL.
            return self.reply(502)
        recent[d["attemptId"]] = now
        return self.reply(202)

class Server(socketserver.UnixStreamServer):
    def handle_error(self, *_):
        # Never log request content or traceback.
        pass

os.umask(0o007)
if os.path.exists(SOCKET):
    os.unlink(SOCKET)
with Server(SOCKET, Handler) as server:
    os.chown(SOCKET, -1, grp.getgrnam("www").gr_gid)
    os.chmod(SOCKET, 0o660)
    server.serve_forever()
