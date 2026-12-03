<?php
// Run from cPanel cron every five minutes: php /home/ACCOUNT/inclusivemap.app/companion_reminders.php
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/mail_helper.php';
require_once __DIR__ . '/push_helper.php';

// Reuse the existing five-minute cron; the backup itself runs only once per day.
try { require __DIR__ . '/full_backup.php'; }
catch (Throwable $error) { error_log('Daily full backup: ' . $error->getMessage()); }

$lock = fopen(sys_get_temp_dir() . '/inclusive_map_companion_reminders.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) exit;

require_once __DIR__ . '/security-controls.php';
try { maps_security_prune_password_resets(maps_db(), time()); }
catch (Throwable $error) { error_log('Password reset retention cleanup failed'); }

require_once __DIR__ . '/account-data-erasure.php';
try {
    imv_account_photo_erasure_schema(maps_db());
    imv_run_account_photo_erasure(maps_db(), time());
} catch (Throwable $error) {
    error_log('Account photo erasure worker failed');
}

$zone = new DateTimeZone('Asia/Tbilisi');
$now = new DateTimeImmutable('now', $zone);
$requestsFile = __DIR__ . '/volunteer_requests.json';
$requests = MapsStore::read($requestsFile);
$users = MapsStore::read(__DIR__ . '/users.json');
$usersById = [];
foreach ($users as $user) $usersById[$user['id']] = $user;
$pushTokens = maps_push_tokens();

foreach ($requests as $request) {
    if (($request['status'] ?? '') !== 'accepted') continue;
    $dateText = (string)($request['date_time'] ?? '');
    if (!preg_match('/^(\d{4}-\d{2}-\d{2})(?:\s+(\d{2}:\d{2}))?/', $dateText, $match)) continue;
    $startTime = $request['start_time'] ?? ($match[2] ?? '');
    $start = DateTimeImmutable::createFromFormat('!Y-m-d H:i', $match[1] . ' ' . $startTime, $zone);
    $endTime = $request['end_time'] ?? '';
    $end = $endTime !== '' ? DateTimeImmutable::createFromFormat('!Y-m-d H:i', $match[1] . ' ' . $endTime, $zone) : ($start ? $start->modify('+1 hour') : false);
    if (!$start || !$end || $end <= $start) continue;

    if ($now < $end || $now > $end->modify('+1 hour')) continue;

    foreach (['requester', 'volunteer'] as $role) {
        $userId = $request[$role . '_id'] ?? '';
        $user = $usersById[$userId] ?? null;
        $flag = $role . '_end_reminder_sent';
        $pushFlag = $role . '_end_push_sent';
        $alreadyConfirmed = !empty($request[$role . '_confirmed_complete']);
        if ($userId !== '' && !$alreadyConfirmed && empty($request[$pushFlag])) {
            $targets = array_values(array_filter($pushTokens, static function ($row) use ($userId) {
                return is_array($row) && (string)($row['user_id'] ?? '') === (string)$userId;
            }));
            if (maps_push_send($targets,
                'მეგზურობის დასრულების დროა',
                $role === 'requester' ? 'დაადასტურეთ დასრულება; შემდეგ შეაფასეთ მეგზური და ობიექტი.' : 'გახსენით მისია და დაადასტურეთ დასრულება.',
                'end_reminder', (string)$request['id'])) {
                try {
                    MapsStore::edit($requestsFile, function (&$rows) use ($request, $pushFlag) {
                        foreach ($rows as &$row) {
                            if ($row['id'] === $request['id']) { $row[$pushFlag] = date('c'); break; }
                        }
                    });
                } catch (Throwable $error) {
                    error_log('Companion push reminder flag failed: ' . $error->getMessage());
                }
            }
        }
        if (!$user || empty($user['email']) || !empty($request[$flag])) continue;
        if ($alreadyConfirmed) continue;
        $name = htmlspecialchars((string)($user['full_name'] ?? ''), ENT_QUOTES, 'UTF-8');
        $sent = send_templated_email($user['email'], $role === 'requester' ? 'end_reminder_requester' : 'end_reminder', [
            'full_name' => $name,
            'place_title' => htmlspecialchars((string)($request['place_title'] ?? ''), ENT_QUOTES, 'UTF-8'),
            'date_time' => htmlspecialchars($dateText, ENT_QUOTES, 'UTF-8'),
            'meeting_point' => htmlspecialchars((string)($request['meeting_point'] ?? ''), ENT_QUOTES, 'UTF-8')
        ]);
        if (!$sent) {
            error_log('Companion reminder failed: ' . $request['id'] . ' ' . $role . ' end');
            continue;
        }
        try {
            MapsStore::edit($requestsFile, function (&$rows) use ($request, $flag) {
                foreach ($rows as &$row) {
                    if ($row['id'] === $request['id']) {
                        $row[$flag] = date('c');
                        break;
                    }
                }
            });
        } catch (Throwable $error) {
            error_log('Companion reminder flag failed: ' . $error->getMessage());
        }
    }
}

// Review reminders use the same scheduler and never create more than one follow-up.
try {
    require_once __DIR__.'/volunteer-review-service.php';
    require_once __DIR__.'/notification-center-helper.php';
    $reviewDb=maps_db();imv_notice_schema($reviewDb);
    foreach($reviewDb->query('SELECT DISTINCT user_id FROM volunteer_review_prompts WHERE dismissed=0 AND reminded_at IS NULL')->fetchAll(PDO::FETCH_COLUMN) as $reviewUser) vr_remind($reviewDb,(string)$reviewUser);
} catch(Throwable $error) { error_log('Volunteer review reminders: '.$error->getMessage()); }

flock($lock, LOCK_UN);
fclose($lock);
