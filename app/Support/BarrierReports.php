<?php
require_once dirname(__DIR__) . '/Database/Connection.php';

function barrier_reports_db(): PDO
{
    static $ready = false;
    $db = MapsDatabaseConnection::get();
    if ($ready) return $db;
    $db->exec('CREATE TABLE IF NOT EXISTS barrier_reports (
        id CHAR(32) NOT NULL PRIMARY KEY,
        category VARCHAR(40) NOT NULL,
        severity VARCHAR(20) NOT NULL,
        address VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        latitude DECIMAL(10,7) NOT NULL,
        longitude DECIMAL(10,7) NOT NULL,
        photo_path VARCHAR(255) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT \'pending\',
        moderator_note TEXT NULL,
        reporter_hash CHAR(64) NOT NULL,
        reporter_user_id VARCHAR(64) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY idx_barrier_status_created (status, created_at),
        KEY idx_barrier_reporter_created (reporter_hash, created_at),
        KEY idx_barrier_user_created (reporter_user_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
    if (!$db->query("SHOW COLUMNS FROM barrier_reports LIKE 'reporter_user_id'")->fetch()) {
        try {
            $db->exec('ALTER TABLE barrier_reports ADD COLUMN reporter_user_id VARCHAR(64) NULL, ADD KEY idx_barrier_user_created (reporter_user_id, created_at)');
        } catch (PDOException $error) {
            if (!$db->query("SHOW COLUMNS FROM barrier_reports LIKE 'reporter_user_id'")->fetch()) throw $error;
        }
    }
    $ready = true;
    return $db;
}

function barrier_report_categories(): array
{
    return ['stairs_no_ramp', 'blocked_path', 'damaged_ramp', 'broken_traffic_light',
        'inaccessible_door', 'inaccessible_toilet', 'other_barrier'];
}

function barrier_report_statuses(): array
{
    return ['pending', 'verified', 'in_progress', 'resolved', 'rejected'];
}

const BARRIER_PUBLIC_STATUSES = ['verified', 'in_progress', 'resolved'];

function barrier_guest_hash(): string
{
    $key = $_COOKIE['barrier_receipt'] ?? '';
    return is_string($key) && preg_match('/\A[a-f0-9]{64}\z/', $key)
        ? hash('sha256', 'barrier-receipt:' . $key) : '';
}

function barrier_photo_url(array $report): string
{
    return empty($report['photo_path']) ? '' : '/barrier-photo.php?id=' . rawurlencode($report['id']);
}

function barrier_report_photo_name(string $path, string $id): ?string
{
    if (!preg_match('/\A[a-f0-9]{32}\z/', $id)) return null;
    return preg_match('#\A/private-image\.php\?file=(barrier_' . $id . '\.(?:jpg|png|webp))\z#', $path, $match)
        ? $match[1] : null;
}
