<?php

function imv_mission_is_tour(array $stops): bool {
    foreach ($stops as $stop) {
        if (is_array($stop) && !empty($stop['tourism_id'])) return true;
    }
    return false;
}

function imv_mission_display_title(array $request, string $fallback): string {
    if (empty($request['outing_id'])) return $fallback;
    $stops = is_array($request['outing_stops'] ?? null) ? array_values($request['outing_stops']) : [];
    $count = count($stops);
    $tour = imv_mission_is_tour($stops);
    if ($count === 1) {
        $venue = trim((string)($stops[0]['title'] ?? ''));
        if ($venue === '') $venue = preg_replace('/^(?:ტური|Tour) · /u', '', $fallback);
        return $tour ? ($venue !== '' ? 'ტური · '.$venue : 'ტური') : $venue;
    }
    if ($tour) return 'ტური '.$count.' ობიექტზე';
    return $count > 1 ? 'თანხლება '.$count.' ადგილზე' : 'თანხლების მოთხოვნა';
}
