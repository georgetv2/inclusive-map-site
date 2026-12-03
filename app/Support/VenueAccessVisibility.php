<?php
declare(strict_types=1);

final class MapsVenueAccessVisibility
{
    public const LABELS = [
        'entrance' => 'შესასვლელი და პანდუსი',
        'interior' => 'შიდა სივრცე',
        'restroom' => 'სველი წერტილი',
        'parking' => 'პარკინგი',
    ];

    public static function selection(array $values): array
    {
        return array_values(array_filter(array_keys(self::LABELS), static fn(string $key): bool =>
            in_array($key, $values, true)
        ));
    }

    public static function category(array $record): array
    {
        return is_array($record['visibleAccess'] ?? null)
            ? self::selection($record['visibleAccess'])
            : array_keys(self::LABELS);
    }

    public static function forPlace(array $place, array $categoriesById): array
    {
        $defaults = self::category($categoriesById[$place['category'] ?? ''] ?? []);
        $extra = $place['extraVisibleAccess'] ?? [];
        return self::selection(array_merge($defaults, is_array($extra) ? $extra : []));
    }
}
