<?php
declare(strict_types=1);

final class MapsPlacePermalinks
{
    public const BRANDS = [
        ['id' => 'mcdonalds', 'title' => 'McDonald\'s', 'ge' => 'მაკდონალდსი', 'en' => 'McDonald\'s'],
        ['id' => 'wendys', 'title' => 'Wendy\'s', 'ge' => 'ვენდისი', 'en' => 'Wendy\'s'],
        ['id' => 'dunkin', 'title' => 'Dunkin', 'ge' => 'დანკინი', 'en' => 'Dunkin'],
        ['id' => 'tbc', 'title' => 'TBC Bank', 'ge' => 'თიბისი', 'en' => 'TBC Bank'],
        ['id' => 'bog', 'title' => 'Bank of Georgia', 'ge' => 'საქართველოს ბანკი', 'en' => 'Bank of Georgia'],
        ['id' => 'liberty', 'title' => 'Liberty Bank', 'ge' => 'ლიბერთი', 'en' => 'Liberty Bank'],
        ['id' => 'nikora', 'title' => 'Nikora', 'ge' => 'ნიკორა', 'en' => 'Nikora'],
        ['id' => 'carrefour', 'title' => 'Carrefour', 'ge' => 'კარფური', 'en' => 'Carrefour'],
        ['id' => 'aversi', 'title' => 'Aversi', 'ge' => 'ავერსი', 'en' => 'Aversi'],
        ['id' => 'psp', 'title' => 'PSP', 'ge' => 'პსპ', 'en' => 'PSP'],
        ['id' => 'gpc', 'title' => 'GPC', 'ge' => 'ჯიპისი', 'en' => 'GPC'],
        ['id' => 'pharmadepot', 'title' => 'Pharmadepot', 'ge' => 'ფარმადეპო', 'en' => 'Pharmadepot'],
        ['id' => 'agrohub', 'title' => 'AgroHub', 'ge' => 'აგროჰაბი', 'en' => 'AgroHub'],
        ['id' => 'goodwill', 'title' => 'Goodwill', 'ge' => 'გუდვილი', 'en' => 'Goodwill'],
        ['id' => 'zoommer', 'title' => 'Zoommer', 'ge' => 'ზუმერი', 'en' => 'Zoommer'],
        ['id' => 'alta', 'title' => 'Alta', 'ge' => 'ალტა', 'en' => 'Alta'],
        ['id' => 'spar', 'title' => 'Spar', 'ge' => 'სპარი', 'en' => 'Spar'],
        ['id' => 'europroduct', 'title' => 'Europroduct', 'ge' => 'ევროპროდუქტი', 'en' => 'Europroduct']
    ];

    public static function slug(string $label): string
    {
        $slug = mb_strtolower(str_replace(["'", '’'], '', $label), 'UTF-8');
        $slug = trim((string)preg_replace('/[^\p{L}\p{N}]+/u', '-', $slug), '-');
        return rtrim(mb_substr($slug, 0, 72, 'UTF-8'), '-');
    }

    public static function brand(array $place): ?array
    {
        foreach (self::BRANDS as $brand) {
            if (($place['titleEN'] ?? '') === $brand['title']) return $brand;
        }
        return null;
    }

    public static function brandPath(array $brand, bool $english): string
    {
        return ($english ? '/en' : '') . '/places/' . rawurlencode(self::slug($english ? $brand['en'] : $brand['ge']));
    }

    public static function findBrand(string $slug): ?array
    {
        foreach (self::BRANDS as $brand) {
            if (in_array($slug, [self::slug($brand['ge']), self::slug($brand['en']), $brand['id']], true)) return $brand;
        }
        return null;
    }

    public static function label(array $place, string $field, bool $english): string
    {
        $preferred = trim((string)($place[$field . ($english ? 'EN' : 'GE')] ?? ''));
        return $preferred !== '' ? $preferred : trim((string)($place[$field . ($english ? 'GE' : 'EN')] ?? ''));
    }

    public static function path(array $place, bool $english): string
    {
        $id = (string)$place['id'];
        $brand = self::brand($place);
        $label = self::label($place, $brand ? 'address' : 'title', $english);
        $slug = self::slug($label) ?: ($brand ? 'branch' : 'place');
        return ($brand ? self::brandPath($brand, $english) : ($english ? '/en' : '') . '/places')
            . '/' . rawurlencode($slug) . '-' . $id;
    }

    public static function indexable(array $place): bool
    {
        return preg_match('/^[1-9][0-9]{0,9}$/D', (string)($place['id'] ?? '')) === 1
            && ($place['category'] ?? '') !== 'tourism'
            && self::label($place, 'title', false) !== '';
    }
}
