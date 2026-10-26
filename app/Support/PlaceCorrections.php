<?php
require_once dirname(__DIR__) . '/Database/Connection.php';

function place_corrections_db(): PDO
{
    $db = MapsDatabaseConnection::get();
    static $ready = false;
    if (!$ready) {
        $db->exec("CREATE TABLE IF NOT EXISTS place_corrections (
            id CHAR(32) NOT NULL PRIMARY KEY,
            place_id BIGINT NOT NULL,
            place_title VARCHAR(255) NOT NULL,
            reporter_user_id VARCHAR(128) NOT NULL,
            category VARCHAR(32) NOT NULL,
            description TEXT NOT NULL,
            photo_path VARCHAR(255) NOT NULL DEFAULT '',
            status VARCHAR(20) NOT NULL DEFAULT 'new',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            KEY correction_status_created (status, created_at),
            KEY correction_reporter_created (reporter_user_id, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
        $ready = true;
    }
    return $db;
}

function place_correction_categories(): array
{
    return ['accessibility' => 'ადაპტაცია', 'address' => 'მისამართი / ლოკაცია',
        'hours' => 'სამუშაო საათები', 'closed' => 'ობიექტი დახურულია', 'other' => 'სხვა'];
}

function place_correction_statuses(): array
{
    return ['new' => 'ახალი', 'reviewing' => 'განხილვაში', 'processed' => 'დამუშავებული'];
}
