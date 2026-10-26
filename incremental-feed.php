<?php
// Session-scoped fingerprints allow delta updates without schema changes.
function incremental_feed(array $rows, string $scope, array $meta = []): array {
    $key = hash('sha256', $scope . '|' . (string)($_SESSION['user_id'] ?? '') . '|' . (string)($_SESSION['role'] ?? ''));
    $previous = $_SESSION['incremental_feeds'][$key] ?? null;
    $hashes = []; $order = []; $changed = [];
    foreach ($rows as $row) { $id = (string)$row['id']; $order[] = $id; $hashes[$id] = hash('sha256', json_encode($row)); }
    $token = hash('sha256', json_encode([$hashes, $meta]));
    $delta = $previous && !empty($_GET['since']) && hash_equals($previous['token'], (string)$_GET['since']);
    foreach ($rows as $row) if (!$delta || ($previous['hashes'][(string)$row['id']] ?? '') !== $hashes[(string)$row['id']]) $changed[] = $row;
    $removed = $delta ? array_values(array_diff(array_keys($previous['hashes']), $order)) : [];
    if (!isset($_SESSION['incremental_feeds'])) $_SESSION['incremental_feeds'] = [];
    unset($_SESSION['incremental_feeds'][$key]);
    $_SESSION['incremental_feeds'][$key] = ['token' => $token, 'hashes' => $hashes];
    while (count($_SESSION['incremental_feeds']) > 12) array_shift($_SESSION['incremental_feeds']);
    return array_merge(['success' => true, 'items' => $changed, 'removed' => $removed, 'order' => $order, 'reset' => !$delta, 'token' => $token], $meta);
}
function incremental_limit(): int { return max(1, min(10000, (int)($_GET['limit'] ?? 30))); }
