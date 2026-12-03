<?php
declare(strict_types=1);

const IMV_MISSION_EXPIRED = 'expired_unassigned';

function imv_unassigned_mission_expired(array $mission, DateTimeImmutable $now): bool
{
    if (!in_array($mission['status'] ?? '', ['pending', 'offered'], true)) return false;
    if (!preg_match('/^(\d{4}-\d{2}-\d{2})(?=[ T]|$)/', (string)($mission['date_time'] ?? ''), $match)) return false;

    $zone = new DateTimeZone('Asia/Tbilisi');
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $match[1], $zone);
    if (!$date || $date->format('Y-m-d') !== $match[1]) return false;

    $end = (string)($mission['end_time'] ?? '');
    $start = (string)($mission['start_time'] ?? '');
    $clock = '/^(?:[01]\d|2[0-3]):[0-5]\d$/D';
    if (preg_match($clock, $end)) {
        $deadline = $date->setTime((int)substr($end, 0, 2), (int)substr($end, 3, 2));
        if (preg_match($clock, $start) && $end < $start) $deadline = $deadline->modify('+1 day');
    } else {
        // Older records without an end time expire after the scheduled day.
        $deadline = $date->modify('+1 day');
    }
    return $now >= $deadline;
}

function imv_archive_unassigned_missions(PDO $db): void
{
    $now = new DateTimeImmutable('now', new DateTimeZone('Asia/Tbilisi'));
    $candidates = $db->prepare("SELECT id,payload FROM volunteer_requests WHERE status IN ('pending','offered') AND event_time < ?");
    $candidates->execute([$now->modify('+1 day')->format('Y-m-d')]);
    $archive = $db->prepare("UPDATE volunteer_requests
        SET status=?, payload=JSON_SET(payload,'$.status',?)
        WHERE id=? AND status IN ('pending','offered') AND BINARY payload=BINARY ?");
    foreach ($candidates->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $mission = json_decode($row['payload'], true);
        if (is_array($mission) && imv_unassigned_mission_expired($mission, $now)) {
            $archive->execute([IMV_MISSION_EXPIRED, IMV_MISSION_EXPIRED, $row['id'], $row['payload']]);
        }
    }
}
