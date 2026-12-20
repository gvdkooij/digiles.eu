<?php
declare(strict_types=1);
// Digiles results gateway: no credentials, no persistent storage.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function respond(int $code, string $status): never {
    http_response_code($code);
    echo json_encode(['status' => $status]);
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST'); respond(405, 'method_not_allowed');
}
if (($_SERVER['HTTPS'] ?? '') !== 'on' || ($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://digiles.eu'
    || !empty($_SERVER['QUERY_STRING'])) respond(403, 'forbidden');
if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json')
    respond(415, 'unsupported_media_type');
$length = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($length < 2 || $length > 4096) respond(413, 'invalid_size');
$body = file_get_contents('php://input', false, null, 0, 4097);
if ($body === false || strlen($body) !== $length || strlen($body) > 4096)
    respond(400, 'invalid_request');
if (!function_exists('curl_init')) respond(503, 'unavailable');
$ch = curl_init('http://localhost/results');
curl_setopt_array($ch, [
    CURLOPT_UNIX_SOCKET_PATH => '/run/digiles-results/relay.sock',
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $body,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT_MS => 1000,
    CURLOPT_TIMEOUT_MS => 11000,
    CURLOPT_FOLLOWLOCATION => false,
]);
$result = curl_exec($ch);
$code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
curl_close($ch);
if ($result === false) respond(503, 'unavailable');
$statuses = [202=>'accepted', 400=>'invalid_request', 403=>'forbidden', 413=>'invalid_size',
    429=>'rate_limited', 502=>'delivery_uncertain', 503=>'unavailable'];
respond(isset($statuses[$code]) ? $code : 502, $statuses[$code] ?? 'delivery_uncertain');
