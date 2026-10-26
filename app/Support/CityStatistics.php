<?php
declare(strict_types=1);

final class CityStatistics
{
    public const FEATURES = ['wheelchair', 'ramp', 'toilet', 'parking'];

    public static function city(array $place, array $names): string
    {
        $clean = static function ($value): string {
            return mb_strtolower(trim(preg_replace('/\s+\d{4}$/u', '', (string)$value)));
        };
        $aliases = ["t'bilisi" => 'Tbilisi', 't’bilisi' => 'Tbilisi', 'tbilisi city' => 'Tbilisi'];
        $lookup = $aliases;
        foreach ($names as $en => $ka) { $lookup[$clean($en)] = $en; $lookup[$clean($ka)] = $en; }
        $explicit = $clean($place['city'] ?? '');
        if (isset($lookup[$explicit])) return $lookup[$explicit];
        foreach (['addressEN', 'addressGE'] as $field) {
            foreach (array_reverse(array_slice(explode(',', (string)($place[$field] ?? '')), -4)) as $part) {
                $key = $clean($part);
                if (isset($lookup[$key])) return $lookup[$key];
            }
        }
        return '';
    }

    public static function status(array $place, string $feature): string
    {
        $features = is_array($place['features'] ?? null) ? $place['features'] : [];
        $google = ['wheelchair' => 'entrance', 'toilet' => 'restroom', 'parking' => 'parking'];
        $profile = ['wheelchair' => 'entrance', 'ramp' => 'ramp', 'toilet' => 'toilet', 'parking' => 'parking'];
        $value = $place['accessProfile'][$profile[$feature]] ?? null;
        $g = isset($google[$feature]) ? ($place['googleAccessibility'][$google[$feature]] ?? null) : null;
        $yes = in_array($feature, $features, true) || $value === 'yes' || $g === true;
        $no = $value === 'no' || $g === false;
        if ($yes && $no) return 'unknown';
        if ($yes) return 'yes';
        if ($no) return 'no';
        return 'unknown';
    }

    public static function build(iterable $places, array $tourism, array $names, array $regions): array
    {
        $groups = []; $seen = []; $unlocated = 0; $excluded = 0;
        $canonical = [];
        foreach (array_keys($regions['cityRegions'] ?? []) as $city) {
            if (isset($names[$city])) $canonical[$names[$city]] = $city;
        }
        $canonicalCity = static function (string $city) use ($canonical, $names): string { return $canonical[$names[$city] ?? ''] ?? $city; };
        foreach ($places as $place) {
            if (!is_array($place)) continue;
            // Tourism mirror records are already represented by the separate catalogue.
            if (($place['category'] ?? '') === 'tourism' || !empty($place['is_test']) || !empty($place['is_demo'])) { $excluded++; continue; }
            $identity = !empty($place['googlePlaceId']) ? 'google:' . $place['googlePlaceId'] : 'id:' . ($place['id'] ?? '');
            if ($identity === 'id:' || isset($seen[$identity])) { $excluded++; continue; }
            $seen[$identity] = true;
            $city = $canonicalCity(self::city($place, $names));
            if ($city === '') $unlocated++;
            $region = $city !== '' ? (string)($regions['cityRegions'][$city] ?? '') : '';
            $category = (string)($place['category'] ?? 'other');
            $key = $city . '|' . $category;
            if (!isset($groups[$key])) $groups[$key] = ['city' => $city, 'cityKa' => $names[$city] ?? $city, 'region' => $region, 'regionKa' => $regions['regions'][$region] ?? $region,
                'category' => $category, 'count' => 0, 'verified' => 0, 'dated' => 0,
                'features' => array_fill_keys(self::FEATURES, ['yes' => 0, 'no' => 0, 'unknown' => 0])];
            $groups[$key]['count']++;
            if (($place['verified'] ?? false) === true) $groups[$key]['verified']++;
            if (preg_match('/^\d{4}-\d{2}-\d{2}/', (string)($place['accessibilityCheckedAt'] ?? ''))) $groups[$key]['dated']++;
            foreach (self::FEATURES as $feature) $groups[$key]['features'][$feature][self::status($place, $feature)]++;
        }
        $tourGroups = []; $tourSeen = []; $linked = 0;
        foreach ($tourism as $place) {
            $id = (string)($place['id'] ?? '');
            if ($id === '' || isset($tourSeen[$id])) continue;
            $tourSeen[$id] = true;
            $city = $canonicalCity(self::city($place, $names));
            $region = (string)($regions['cityRegions'][$city] ?? '');
            $key = $city . '|' . $region;
            if (!isset($tourGroups[$key])) $tourGroups[$key] = ['city' => $city, 'region' => $region, 'count' => 0];
            $tourGroups[$key]['count']++;
            if (!empty($place['mainPlaceId'])) $linked++;
        }
        return ['groups' => array_values($groups), 'tourism' => array_values($tourGroups), 'tourismLinked' => $linked,
            'unlocated' => $unlocated, 'excluded' => $excluded, 'methodVersion' => '1.0'];
    }
}
