<?php
// Read-only outing details, available only inside the authenticated manager.
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit; }

function manager_mission_members(array $requests, array $users): array {
    $planIds = [];
    foreach ($requests as $request) {
        if (!empty($request['outing_id'])) $planIds[(string)$request['outing_id']] = true;
    }
    if (!$planIds) return [];
    $names = [];
    foreach ($users as $user) $names[(string)($user['id'] ?? '')] = $user['full_name'] ?? $user['username'] ?? 'მომხმარებელი';
    $members = [];
    try {
        $ids = array_keys($planIds);
        $query = manager_db()->prepare('SELECT plan_id,user_id,status FROM outing_members WHERE plan_id IN (' . implode(',', array_fill(0, count($ids), '?')) . ') ORDER BY plan_id,updated_at,user_id');
        $query->execute($ids);
        foreach ($query->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $members[(string)$row['plan_id']][] = ['id'=>(string)$row['user_id'], 'name'=>$names[(string)$row['user_id']] ?? 'მომხმარებელი', 'status'=>(string)$row['status']];
        }
    } catch (Throwable $error) {
        error_log('Manager outing participants could not be loaded');
        foreach (array_keys($planIds) as $id) $members[$id] = null;
    }
    return $members;
}

function manager_mission_member_status(string $status): string {
    return ['pending'=>'პასუხის მოლოდინში', 'accepted'=>'დაადასტურა', 'declined'=>'უარი თქვა', 'withdrawn'=>'მოწვევა გაუქმებულია'][$status] ?? 'სტატუსი უცნობია';
}

function manager_mission_stops(array $request): array {
    return array_values(array_filter(is_array($request['outing_stops'] ?? null) ? $request['outing_stops'] : [], 'is_array'));
}
