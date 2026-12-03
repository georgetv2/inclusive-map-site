<?php
declare(strict_types=1);

function imv_completed_volunteer_missions(PDO $db, string $volunteerId): int
{
    $query = $db->prepare("SELECT COUNT(*) FROM volunteer_requests WHERE volunteer_id = ? AND status = 'completed'");
    $query->execute([$volunteerId]);
    return (int)$query->fetchColumn();
}
