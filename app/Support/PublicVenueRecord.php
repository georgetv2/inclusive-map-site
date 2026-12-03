<?php
declare(strict_types=1);
require_once dirname(__DIR__, 2) . '/security-controls.php';
require_once __DIR__ . '/VenueAccessVisibility.php';

final class MapsPublicVenueRecord
{
    private const FIELDS = [
        'id', 'titleGE', 'titleEN', 'addressGE', 'addressEN', 'addressOriginal', 'addressCheckedAt',
        'category', 'city', 'lat', 'lng', 'features', 'verified', 'venuePhotoUrl', 'googleMapsLink',
        'googlePlaceId', 'googleAccessibility', 'accessProfile', 'verificationChecks', 'verificationMethod',
        'accessibilityCheckedAt', 'accessibilityInterpretation', 'accessibilitySource', 'accessibilitySourceUrl',
        'rampSource', 'details', 'hoursTextGE', 'hoursTextEN', 'openingHoursSchedule', 'openingHoursUnknown',
        'parkingCode', 'accessibleParkingSpaces', 'parkingLocationApproximate', 'companionEnabled',
        'sourceDataset', 'sourceRecordId', 'sourceUrl', 'tourismAccessibilityStatus', 'tourismId',
    ];

    public static function fromStorage(array $record, array $categoriesById = []): array
    {
        static $fields;
        $fields ??= array_fill_keys(self::FIELDS, true);
        $public = array_intersect_key($record, $fields);
        $visible = MapsVenueAccessVisibility::forPlace($record, $categoriesById);
        if (count($visible) < count(MapsVenueAccessVisibility::LABELS)) {
            $public['visibleAccess'] = $visible;
        }
        foreach (['accessibilitySourceUrl', 'sourceUrl', 'googleMapsLink'] as $field) {
            if (!isset($public[$field])) continue;
            $value = $public[$field];
            $safe = $field === 'googleMapsLink' ? maps_security_google_maps_link($value)
                : (is_string($value) ? maps_security_external_site_url($value) : null);
            if ($safe === null) unset($public[$field]);
            else $public[$field] = $safe;
        }
        // Verify only copies these top-level fields when a moderator selects them for publication.
        if (($record['source'] ?? '') === 'verify') {
            $website = $record['website'] ?? '';
            $website = is_string($website) ? maps_security_external_site_url($website, true, 508) : null;
            if ($website !== null && $website !== '') $public['website'] = $website;
            $email = $record['email'] ?? '';
            if (is_string($email) && strlen($email) <= 254 && filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $public['email'] = $email;
            }
            $phone = $record['phone'] ?? '';
            if (is_string($phone) && strlen($phone) <= 60 && preg_match('/\A[+0-9(). -]+\z/', $phone)) {
                $digits = strlen(preg_replace('/\D/', '', $phone));
                if ($digits >= 5 && $digits <= 20) $public['phone'] = $phone;
            }
        }
        if (is_array($public['verificationChecks'] ?? null)) {
            foreach ($public['verificationChecks'] as &$check) {
                $check = is_array($check) ? array_intersect_key($check, ['answer' => true, 'checkedAt' => true]) : $check;
            }
            unset($check);
        }
        return $public;
    }
}
