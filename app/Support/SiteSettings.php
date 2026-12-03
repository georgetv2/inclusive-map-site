<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/Database/Connection.php';
require_once dirname(__DIR__) . '/Data/DatasetRepository.php';
final class MapsSiteSettings {
 private static ?array $cache=null;
 public static function all():array {if(self::$cache!==null)return self::$cache;$data=(new MapsDatasetRepository())->fetch('config');$defaults=['contact'=>['email'=>'info@inclusivehub.ge','phone_display'=>'+995 591 49 99 66','phone_href'=>'+995591499966','address_ge'=>'','address_en'=>'9a Shalva Nutsubidze St, Apt 11, Tbilisi, Georgia','website'=>'https://www.inclusivehub.ge'],'business'=>['annual_fee'=>35,'currency'=>'GEL','bank_name'=>'','iban'=>'GE67TB7947436080100018','organization_name'=>'','organization_id'=>'405868896','director_name'=>'']];return self::$cache=array_replace_recursive($defaults,$data);}
 public static function get(string $path,$default=null){$value=self::all();foreach(explode('.',$path)as$part){if(!is_array($value)||!array_key_exists($part,$value))return$default;$value=$value[$part];}return$value;}

    /** Publish only settings with an explicit browser-facing purpose. */
    public static function publicView(array $settings, bool $includeTranslations = true): array
    {
        $text = ['accordionTitle','catalogSubtitle','disclaimer','headerSubtitle','headerTitle','siteDescription'];
        $seo = ['title','description','keywords','og_title','og_description'];
        $fields = [
            'ge' => $text,
            'en' => $text,
            'contact' => ['address_ge','address_en','email','phone_display','phone_href','website'],
            'business' => ['annual_fee','currency','director_name','organization_id','organization_name'],
            'features' => ['add_place','assistant','companion','hub_services','messages','navigator','onboarding','pin_hints','projects','scanner'],
            'ai_content' => ['ge','en'],
        ];
        $public = [];
        foreach ($fields as $section => $keys) {
            if (isset($settings[$section])) $public[$section] = self::publicFields($settings[$section], $keys);
        }

        $design = ['text_color','muted_color','button_color','panel_color','pin_color','pin_color_light',
            'mission_open_color','mission_offered_color','mission_confirmed_color','mission_completed_color',
            'pin_size','volunteer_pin_size','cluster_threshold','info_logo','info_banner'];
        $ui = $settings['managed_ui'] ?? [];
        if (isset($ui['design'])) $public['managed_ui']['design'] = self::publicFields($ui['design'], $design);
        $ai = $settings['managed_ai'] ?? [];

        foreach (['ge','en'] as $lang) {
            if (isset($settings['seo'][$lang])) $public['seo'][$lang] = self::publicFields($settings['seo'][$lang], $seo);
            if ($includeTranslations && isset($settings['translations'][$lang])) {
                $public['translations'][$lang] = self::publicTextMap($settings['translations'][$lang]);
            }
            foreach (['copy','guide_words'] as $key) {
                if (isset($ui[$key][$lang])) $public['managed_ui'][$key][$lang] = self::publicTextMap($ui[$key][$lang]);
            }
            foreach (['member','volunteer'] as $role) {
                $stages = $ui['guide'][$lang][$role] ?? null;
                if (is_array($stages)) {
                    $public['managed_ui']['guide'][$lang][$role] = array_map(
                        static fn($stage) => self::publicFields($stage, ['title','body','tip','image','desktop_image','mobile_image']),
                        $stages
                    );
                }
            }
            foreach (['places','volunteer'] as $mode) foreach (['desktop','mobile'] as $device) {
                $hints = $ui['hints'][$lang][$mode][$device] ?? null;
                if (is_array($hints)) $public['managed_ui']['hints'][$lang][$mode][$device] = self::publicTextMap($hints);
            }
            $prompts = $ai['quick_prompts'][$lang] ?? null;
            if (is_array($prompts)) {
                $public['managed_ai']['quick_prompts'][$lang] = [];
                foreach ($prompts as $prompt) {
                    if (is_array($prompt) && count($prompt) >= 3 && is_string($prompt[1] ?? null) && is_string($prompt[2] ?? null)) {
                        $public['managed_ai']['quick_prompts'][$lang][] = ['chat', $prompt[1], $prompt[2]];
                    }
                }
            }
        }
        return $public;
    }

    private static function publicFields(mixed $section, array $keys): array
    {
        return is_array($section) ? array_filter(array_intersect_key($section, array_flip($keys)), 'is_scalar') : [];
    }

    private static function publicTextMap(mixed $section): array
    {
        if (!is_array($section)) return [];
        unset($section['__proto__'], $section['constructor'], $section['prototype']);
        return array_filter($section, 'is_string');
    }
}
