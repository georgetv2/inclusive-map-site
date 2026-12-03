<?php
declare(strict_types=1);
require_once __DIR__ . '/session_helper.php';

function maps_document_secret(): string {
    $file = dirname(__DIR__) . '/.inclusive_map_document_key';
    $handle = @fopen($file, 'c+');
    if (!$handle) throw new RuntimeException('Document signing unavailable');
    @chmod($file, 0600);
    try {
        if (!flock($handle, LOCK_EX)) throw new RuntimeException('Document signing unavailable');
        $secret = trim((string)stream_get_contents($handle));
        if ($secret === '') {
            $secret = bin2hex(random_bytes(32));
            rewind($handle);
            if (!ftruncate($handle, 0) || fwrite($handle, $secret) !== strlen($secret) || !fflush($handle)) throw new RuntimeException('Document signing unavailable');
        }
        if (!preg_match('/^[a-f0-9]{64}$/D', $secret)) throw new RuntimeException('Document signing unavailable');
        return $secret;
    } finally { flock($handle, LOCK_UN); fclose($handle); }
}

function maps_document_link(string $page, array $request, ?int $expires = null): string {
    if (empty($_SESSION['logged_in'])) throw new RuntimeException('Administrator required');
    if (!in_array($page, ['print_invoice.php', 'print_agreement.php'], true)) throw new InvalidArgumentException('Unknown document');
    $id = (string)$request['id'];
    $expires = $expires ?? time() + 7 * 86400;
    $signature = hash_hmac('sha256', $page . '|' . $id . '|' . $expires, maps_document_secret());
    return $page . '?' . http_build_query(['id' => $id, 'expires' => $expires, 'signature' => $signature]);
}

function maps_document_require_access(string $page, string|array|null $id): void {
    header('Cache-Control: private, no-store');
    header('Referrer-Policy: no-referrer');
    header('X-Robots-Tag: noindex, nofollow');
    header('X-Content-Type-Options: nosniff');
    if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['GET', 'HEAD'], true)) {
        header('Allow: GET, HEAD');
        http_response_code(405);
        exit;
    }
    if (!empty($_SESSION['logged_in'])) return;
    $expires = filter_var($_GET['expires'] ?? null, FILTER_VALIDATE_INT);
    $signature = $_GET['signature'] ?? '';
    $id = is_array($id) ? (string)($id['id'] ?? '') : (string)$id;
    if ($id !== '' && strlen($id) <= 128 && is_string($signature)
        && $expires !== false && $expires > time() && $expires <= time() + 7 * 86400
        && preg_match('/^[a-f0-9]{64}$/D', $signature)
        && hash_equals(hash_hmac('sha256', $page . '|' . $id . '|' . $expires, maps_document_secret()), $signature)) return;
    http_response_code(403);
    exit('წვდომა უარყოფილია. გამოიყენეთ ადმინისტრაციის მიერ მოწოდებული მოქმედი ბმული.');
}

function maps_document_request(PDO $db, string $id, string $code): ?array {
    if (strlen($id) > 128 || strlen($code) > 128 || ($id === '' && $code === '')) return null;
    // A link signed for a specific record must always resolve by that record's ID.
    if ($id !== '') {
        $statement = $db->prepare('SELECT payload FROM place_requests WHERE active=1 AND id=? LIMIT 1');
        $statement->execute([$id]);
    } else {
        $statement = $db->prepare("SELECT payload FROM place_requests WHERE active=1 AND CAST(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.invoice_code')) AS BINARY)=CAST(? AS BINARY) ORDER BY id LIMIT 1");
        $statement->execute([$code]);
    }
    $value = json_decode((string)$statement->fetchColumn(), true);
    return is_array($value) ? $value : null;
}
