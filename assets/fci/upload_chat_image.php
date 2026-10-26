<?php
require_once dirname(__DIR__, 2) . '/session_helper.php';
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: POST, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

if (!isset($_SESSION['user_id'])) {
    echo json_encode(["success" => false, "error" => "Unauthorized"]);
    exit;
}

if (!isset($_FILES['image'])) {
    echo json_encode(["success" => false, "error" => "No image file uploaded"]);
    exit;
}

$file = $_FILES['image'];
if ($file['error'] !== UPLOAD_ERR_OK) {
    echo json_encode(["success" => false, "error" => "File upload failed with error code: " . $file['error']]);
    exit;
}

// 10MB limit
if ($file['size'] > 10 * 1024 * 1024) {
    echo json_encode(["success" => false, "error" => "Image file size exceeds 10MB limit"]);
    exit;
}

// Verify mime type
$allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!in_array($mimeType, $allowedTypes)) {
    echo json_encode(["success" => false, "error" => "Invalid image type. Allowed types: JPEG, PNG, GIF, WEBP"]);
    exit;
}

// Destination
$uploadDir = __DIR__ . '/uploads/chat';
if (!file_exists($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$ext = pathinfo($file['name'], PATHINFO_EXTENSION);
if (empty($ext)) {
    $ext = ($mimeType === 'image/png') ? 'png' : (($mimeType === 'image/gif') ? 'gif' : (($mimeType === 'image/webp') ? 'webp' : 'jpg'));
}

$filename = uniqid('chat_', true) . '.' . $ext;
$targetPath = $uploadDir . '/' . $filename;

if (move_uploaded_file($file['tmp_name'], $targetPath)) {
    $imageUrl = '/uploads/chat/' . $filename;
    echo json_encode(["success" => true, "image_url" => $imageUrl]);
} else {
    echo json_encode(["success" => false, "error" => "Failed to save uploaded image file"]);
}
