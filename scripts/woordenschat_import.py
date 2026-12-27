"""Translate missing explanations in the original Digiles languages. Run at most once daily."""
import json, os, re, time, urllib.parse, urllib.request
from pathlib import Path

LANGS = 'ar en uk tr ti pt es zh fr pl so'.split()
ROOT = Path(__file__).resolve().parents[1] / 'woordenschat' / 'sets'
CONTACT = os.environ.get('MYMEMORY_CONTACT','').strip()
budget = 48000 if CONTACT else 4800
deadline = time.monotonic() + 2700
cache = {}
failures = set()

class Stop(Exception):
    pass

def translate(text, lang):
    global budget
    if (text,lang) in cache:
        return cache[text,lang]
    if (text,lang) in failures:
        return None
    parts = text.split('\n    ')
    if len(text) > budget or time.monotonic() >= deadline:
        raise Stop
    result = []
    for line in parts:
        if not line.strip():
            result.append('')
            continue
        if len(line.encode()) > 500:
            failures.add((text,lang))
            return None
        budget -= len(line)
        query = dict(q=line,langpair='nl|'+('zh-CN' if lang=='zh' else lang))
        if CONTACT:
            query['de'] = CONTACT
        time.sleep(1)
        try:
            url = 'https://api.mymemory.translated.net/get?' + urllib.parse.urlencode(query)
            with urllib.request.urlopen(url,timeout=25) as response:
                data = json.load(response)
        except (OSError,ValueError):
            raise Stop from None
        if data.get('quotaFinished') or str(data.get('responseStatus'))=='429':
            raise Stop
        tr = (data.get('responseData') or {}).get('translatedText','').strip()
        if (str(data.get('responseStatus'))!='200' or not tr or tr==line or
                re.search('MYMEMORY WARNING|INVALID LANGUAGE|PLEASE SELECT|QUERY LENGTH LIMIT',tr,re.I)):
            failures.add((text,lang))
            return None
        result.append(' '.join(tr.splitlines()))
    cache[text,lang] = '\n    '.join(result)
    return cache[text,lang]

def fields(block):
    return dict(re.findall(r'^([a-z]{2}): (.*(?:\n    .*)*)',block,re.M))

def run():
    files = sorted(ROOT.glob('*.md'))
    if not files:
        raise RuntimeError('Geen woordenlijsten')
    for f in files:
        blocks = f.read_text(encoding='utf8').split('\n## ')
        try:
            for i,block in enumerate(blocks[1:],1):
                values = fields(block)
                for lang in LANGS:
                    if lang in values:
                        continue
                    tr = translate(values['nl'],lang)
                    if tr:
                        blocks[i] = blocks[i].rstrip()+'\n\n'+lang+': '+tr+('\n\n' if i<len(blocks)-1 else '\n')
        except Stop:
            print('Dagportie gestopt. Volgende keer verder.')
            break
        finally:
            updated = '\n## '.join(blocks)
            if updated != f.read_text(encoding='utf8'):
                f.write_text(updated,encoding='utf8')
    missing = sum(len(set(LANGS)-fields(b).keys()) for f in files
                  for b in f.read_text(encoding='utf8').split('\n## ')[1:])
    print('Nog te vertalen:',missing,'Afgekeurde antwoorden:',len(failures))

if __name__ == '__main__':
    run()
