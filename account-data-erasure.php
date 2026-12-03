<?php
declare(strict_types=1);

function imv_erase_account_data(PDO $db, string $userId, ?array &$correctionPhotos = null): array {
    $tables = array_fill_keys($db->query(
        'SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()'
    )->fetchAll(PDO::FETCH_COLUMN), true);
    $delete = static function (string $table, string $condition, array $values) use ($db, $tables): void {
        if (!isset($tables[$table])) return;
        $db->prepare("DELETE FROM $table WHERE $condition")->execute($values);
    };

    $missions = $db->prepare('SELECT id,requester_id,volunteer_id,status,payload FROM volunteer_requests WHERE requester_id=? OR volunteer_id=? FOR UPDATE');
    $missions->execute([$userId, $userId]);
    $save = $db->prepare('UPDATE volunteer_requests SET requester_id=?,volunteer_id=?,status=?,payload=? WHERE id=?');
    foreach ($missions->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $mission = json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR);
        $owns = $row['requester_id'] === $userId;
        $status = in_array($row['status'], ['completed','cancelled','canceled','rejected','declined'], true) ? $row['status'] : 'cancelled';
        if ($owns) {
            $delete('chat_messages', 'request_id IN (?,?)', [$row['id'], 'group:'.$row['id']]);
            $delete('chat_read_receipts', 'request_id IN (?,?)', [$row['id'], 'group:'.$row['id']]);
            $mission = array_intersect_key($mission, array_flip([
                'id','request_code','place_id','timestamp','completed_at',
                'volunteer_id','volunteer_name','volunteer_avatar'
            ]));
            $mission['requester_id'] = '';
            $mission['user_name'] = 'მომხმარებელი';
        }
        if ($row['volunteer_id'] === $userId) {
            foreach (['volunteer_id','volunteer_name','volunteer_phone','volunteer_avatar','volunteer_email','volunteer_age'] as $field) unset($mission[$field]);
        }
        if (($mission['cancelled_by'] ?? '') === $userId) unset($mission['cancelled_by']);
        $mission['status'] = $status;
        $save->execute([
            $owns ? '' : $row['requester_id'],
            $row['volunteer_id'] === $userId ? '' : $row['volunteer_id'],
            $status, json_encode($mission, JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR), $row['id'],
        ]);
    }

    $memberLists = $db->prepare("SELECT id,JSON_EXTRACT(payload,'$.outing_group_chat_member_ids') AS members
        FROM volunteer_requests WHERE JSON_CONTAINS(payload,JSON_QUOTE(?),'$.outing_group_chat_member_ids') FOR UPDATE");
    $memberLists->execute([$userId]);
    $saveMembers = $db->prepare("UPDATE volunteer_requests
        SET payload=JSON_SET(payload,'$.outing_group_chat_member_ids',CAST(? AS JSON)) WHERE id=?");
    foreach ($memberLists->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $members = json_decode($row['members'], true, 512, JSON_THROW_ON_ERROR);
        $remaining = array_values(array_filter($members, static fn($id) => $id !== $userId));
        $saveMembers->execute([json_encode($remaining, JSON_THROW_ON_ERROR), $row['id']]);
    }

    if (isset($tables['outing_plans'])) {
        $plans = $db->prepare('SELECT id FROM outing_plans WHERE owner_id=? FOR UPDATE');
        $plans->execute([$userId]);
        foreach ($plans->fetchAll(PDO::FETCH_COLUMN) as $planId) {
            foreach (['outing_logistics','outing_members','outing_guides'] as $table) $delete($table, 'plan_id=?', [$planId]);
        }
        $delete('outing_plans', 'owner_id=?', [$userId]);
    }
    if (isset($tables['volunteer_reviews'])) {
        $reviews = $db->prepare('SELECT id FROM volunteer_reviews WHERE requester_id=? OR volunteer_id=? FOR UPDATE');
        $reviews->execute([$userId, $userId]);
        foreach ($reviews->fetchAll(PDO::FETCH_COLUMN) as $reviewId) {
            foreach (['volunteer_review_audit','volunteer_review_cases','volunteer_review_claims','volunteer_review_state'] as $table) $delete($table, 'review_id=?', [$reviewId]);
        }
        $delete('volunteer_reviews', 'requester_id=? OR volunteer_id=?', [$userId, $userId]);
    }
    if (isset($tables['place_reviews'])) {
        $reviewPath = '$.' . json_encode($userId, JSON_THROW_ON_ERROR);
        $remove = $db->prepare("UPDATE place_reviews SET payload=JSON_REMOVE(payload,?)
            WHERE JSON_CONTAINS_PATH(payload,'one',?)");
        $remove->execute([$reviewPath, $reviewPath]);
    }
    foreach (['place_verifications','verification_new_places'] as $table) {
        if (!isset($tables[$table])) continue;
        $submissions = $db->prepare("SELECT id FROM $table WHERE user_id=? FOR UPDATE");
        $submissions->execute([$userId]);
        foreach ($submissions->fetchAll(PDO::FETCH_COLUMN) as $submissionId) {
            $delete('verification_audit', 'submission_id=?', [$submissionId]);
        }
        $delete($table, 'user_id=?', [$userId]);
    }
    $delete('verification_audit', 'actor=?', [$userId]);
    $delete('verification_auth_codes', 'user_id=?', [$userId]);

    $correctionPhotos = [];
    if (isset($tables['place_corrections'])) {
        $corrections = $db->prepare('SELECT photo_path FROM place_corrections WHERE reporter_user_id=? FOR UPDATE');
        $corrections->execute([$userId]);
        $correctionPhotos = $corrections->fetchAll(PDO::FETCH_COLUMN);
        $delete('place_corrections', 'reporter_user_id=?', [$userId]);
    }

    $pendingPhotos = [];
    if (isset($tables['place_photos'])) {
        $photos = $db->prepare("SELECT id,status,payload FROM place_photos WHERE JSON_VALID(payload) AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.user_id'))=? FOR UPDATE");
        $photos->execute([$userId]);
        $anonymize = $db->prepare("UPDATE place_photos SET payload=JSON_REMOVE(payload,'$.user_id','$.verification_id') WHERE id=?");
        foreach ($photos->fetchAll(PDO::FETCH_ASSOC) as $row) {
            if ($row['status'] === 'approved') {
                $anonymize->execute([$row['id']]);
            } else {
                $pendingPhotos[] = json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR);
                $delete('place_photos', 'id=?', [$row['id']]);
            }
        }
    }

    if (isset($tables['community_projects'])) {
        $projects = $db->prepare("UPDATE community_projects SET owner_id='',owner_name='მომხმარებელი',status=CASE WHEN status IN ('completed','cancelled') THEN status ELSE 'cancelled' END WHERE owner_id=?");
        $projects->execute([$userId]);
    }
    if (isset($tables['community_project_tasks'])) {
        $db->prepare("UPDATE community_project_tasks SET assignee_id='' WHERE assignee_id=?")->execute([$userId]);
    }
    $delete('community_project_updates', 'author_id=?', [$userId]);
    $delete('community_project_events', 'recipient_id=?', [$userId]);
    $delete('community_project_members', 'user_id=?', [$userId]);
    $delete('community_project_messages', 'user_id=?', [$userId]);
    $delete('community_profile_friends', 'user_a=? OR user_b=?', [$userId, $userId]);
    $delete('chat_messages', 'sender_id=?', [$userId]);
    foreach (['api_tokens','password_reset_tokens','chat_read_receipts','community_profile_data','imv_notifications','outing_members','push_device_tokens',
        'volunteer_review_cases','volunteer_review_prompts','admin_chat_deliveries'] as $table) {
        $delete($table, 'user_id=?', [$userId]);
    }
    $delete('users', 'id=?', [$userId]);
    return $pendingPhotos;
}

function imv_account_photo_erasure_schema(PDO $db): void {
    $db->exec('CREATE TABLE IF NOT EXISTS account_photo_erasure (
        user_id VARBINARY(191) PRIMARY KEY,
        payload MEDIUMTEXT NOT NULL,
        next_attempt BIGINT UNSIGNED NOT NULL,
        INDEX account_photo_erasure_due (next_attempt)
    ) ENGINE=InnoDB');
}

function imv_queue_account_photo_erasure(PDO $db, string $userId, array $pendingPhotos, array $correctionPhotos, array $avatars = []): void {
    $payload = json_encode([
        'pending' => array_map(static function (array $photo): array {
            return array_intersect_key($photo, array_flip(['id','extension','pending_storage']));
        }, $pendingPhotos),
        'corrections' => array_values(array_filter($correctionPhotos, 'imv_is_legacy_correction_photo')),
        'avatars' => $avatars,
    ], JSON_THROW_ON_ERROR);
    $db->prepare('INSERT INTO account_photo_erasure (user_id,payload,next_attempt) VALUES (?,?,?)')
        ->execute([$userId, $payload, time()]);
}

function imv_run_account_photo_erasure(PDO $db, int $now): void {
    $due = $db->prepare('SELECT user_id,payload FROM account_photo_erasure WHERE next_attempt<=? ORDER BY next_attempt,user_id LIMIT 10');
    $due->execute([$now]);
    $finish = $db->prepare('DELETE FROM account_photo_erasure WHERE user_id=?');
    $retry = $db->prepare('UPDATE account_photo_erasure SET next_attempt=? WHERE user_id=?');
    foreach ($due->fetchAll(PDO::FETCH_ASSOC) as $job) {
        try {
            $photo = json_decode($job['payload'], true, 512, JSON_THROW_ON_ERROR);
            imv_erase_legacy_correction_photos($photo['corrections']);
            imv_erase_unpublished_place_photos($photo['pending']);
            imv_erase_account_avatars($photo['avatars'] ?? []);
            imv_erase_account_private_images($job['user_id']);
            $finish->execute([$job['user_id']]);
        } catch (Throwable $error) {
            $retry->execute([max($now, time()) + 300, $job['user_id']]);
            error_log('Account photo erasure will be retried');
        }
    }
}

function imv_is_legacy_correction_photo(?string $path): bool {
    return (bool)preg_match('#\A/uploads/place-corrections/[a-f0-9]{32}\.(?:jpg|png|webp)\z#', $path ?? '');
}

function imv_erase_account_avatars(array $objects): void {
    if (!$objects) return;
    require_once __DIR__.'/image-storage.php';
    foreach ($objects as $avatar) {
        $object = imv_owned_avatar_object($avatar['key'] ?? null);
        if ($object === null) continue;
        if (($avatar['remote'] ?? false) === true) {
            imv_image_storage_request('DELETE', $object['key']);
        } else {
            require_once __DIR__.'/session_helper.php';
            $path = get_data_dir().'/'.$object['key'];
            if (is_file($path) && !@unlink($path)) throw new RuntimeException('Avatar file deletion failed');
        }
    }
}

function imv_erase_legacy_correction_photos(array $paths): void {
    foreach ($paths as $path) {
        if (!imv_is_legacy_correction_photo($path)) continue;
        $file = __DIR__ . $path;
        if (is_file($file) && !@unlink($file)) throw new RuntimeException('Legacy correction photo deletion failed');
    }
}

function imv_erase_unpublished_place_photos(array $photos): void {
    if (!$photos) return;
    require_once __DIR__.'/place-photo-storage.php';
    foreach ($photos as $photo) {
        $id = (string)($photo['id'] ?? '');
        $extension = (string)($photo['extension'] ?? '');
        if (!preg_match('/^[a-f0-9]{32}$/D', $id) || !in_array($extension, ['jpg','jpeg','png','webp'], true)) continue;
        foreach (['full','thumb'] as $variant) {
            $name = "$id-$variant.$extension";
            if (($photo['pending_storage'] ?? '') === 'r2-private') {
                imv_image_storage_request('DELETE', 'pending/place-photos/'.$name, '', true);
            } else {
                $path = place_photo_pending_dir().'/'.$name;
                if (is_file($path) && !@unlink($path)) throw new RuntimeException('Pending photo deletion failed');
            }
        }
    }
}

function imv_erase_account_private_images(string $userId): void {
    require_once __DIR__.'/image-storage.php';
    $directory = dirname(__DIR__).'/.maps_private_images';
    if (!is_dir($directory)) return;
    foreach (new DirectoryIterator($directory) as $entry) {
        if (!$entry->isFile() || $entry->isLink() || !preg_match('/^[a-f0-9]{64}\.json$/D', $entry->getFilename())) continue;
        $metadata = json_decode((string)file_get_contents($entry->getPathname()), true);
        if (!in_array($metadata['kind'] ?? '', ['chat','correction'], true) || ($metadata['owner'] ?? '') !== $userId) continue;
        imv_image_storage_request('DELETE', $metadata['key'], '', true);
        if (!@unlink($entry->getPathname())) throw new RuntimeException('Private photo registry cleanup failed');
    }
}
