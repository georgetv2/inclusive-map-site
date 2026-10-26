<?php
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/push_helper.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || empty($_SESSION['user_id'])) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'Authentication required']);
    exit;
}
if (!empty($_SERVER['HTTP_ORIGIN'])) {
    $origin = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $host = explode(':', (string)($_SERVER['HTTP_HOST'] ?? ''))[0];
    if (!is_string($origin) || !hash_equals(strtolower($host), strtolower($origin))) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Forbidden origin']);
        exit;
    }
}
$input = json_decode((string)file_get_contents('php://input'), true);
$token = is_array($input) ? ($input['token'] ?? '') : '';
$remove = is_array($input) && ($input['action'] ?? '') === 'remove';
if (!is_string($token) || strlen($token) < 20 || strlen($token) > 4096 || !preg_match('/^[A-Za-z0-9_:\-]+$/', $token)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid token']);
    exit;
}
$ok = maps_push_change_token((string)$_SESSION['user_id'], (string)($_SESSION['role'] ?? 'requester'), $token, $remove);
if (!$ok) http_response_code(500);
echo json_encode(['success' => $ok]);
