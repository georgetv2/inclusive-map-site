<?php
require_once __DIR__ . '/session_helper.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || empty($_SESSION['user_id'])) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Authentication required']);
    exit;
}
$origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
$host = (string)($_SERVER['HTTP_HOST'] ?? '');
if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site' ||
    ($origin !== '' && ($host === '' || strcasecmp($origin, 'https://' . $host) !== 0))) {
    http_response_code(403);
    exit(json_encode(['success' => false, 'error' => 'Forbidden origin']));
}
$contentType = strtolower(trim(explode(';', (string)($_SERVER['CONTENT_TYPE'] ?? ''), 2)[0]));
if ($contentType !== 'application/json') {
    http_response_code(415);
    exit(json_encode(['success' => false, 'error' => 'Expected JSON']));
}
$input = maps_security_read_web_json(8192) ?? [];
$token = $input['token'] ?? '';
$action = array_key_exists('action', $input) ? $input['action'] : 'register';
if (!in_array($action, ['register', 'remove'], true)) {
    http_response_code(400);
    exit(json_encode(['success' => false, 'error' => 'Invalid action']));
}
if (!is_string($token) || strlen($token) < 20 || strlen($token) > 4096 || !preg_match('/\A[A-Za-z0-9_:\-]+\z/', $token)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid token']);
    exit;
}
$remove = $action === 'remove';
// A registration burst must not exhaust the quota used to unregister on logout.
maps_security_enforce_json_budget($remove ? 'push-token-remove' : 'push-token-register', 20, 1200, (string)$_SESSION['user_id']);
require_once __DIR__ . '/push_helper.php';
$ok = maps_push_change_token((string)$_SESSION['user_id'], (string)($_SESSION['role'] ?? 'requester'), $token, $remove);
if (!$ok) http_response_code(500);
echo json_encode(['success' => $ok]);
