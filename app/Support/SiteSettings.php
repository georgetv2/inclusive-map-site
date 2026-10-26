<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/Database/Connection.php';
require_once dirname(__DIR__) . '/Data/DatasetRepository.php';
final class MapsSiteSettings {
 private static ?array $cache=null;
 public static function all():array {if(self::$cache!==null)return self::$cache;$data=(new MapsDatasetRepository())->fetch('config');$defaults=['contact'=>['email'=>'info@inclusivehub.ge','phone_display'=>'+995 591 49 99 66','phone_href'=>'+995591499966','address_ge'=>'','address_en'=>'9a Shalva Nutsubidze St, Apt 11, Tbilisi, Georgia','website'=>'https://www.inclusivehub.ge'],'business'=>['annual_fee'=>35,'currency'=>'GEL','bank_name'=>'','iban'=>'GE67TB7947436080100018','organization_name'=>'','organization_id'=>'405868896','director_name'=>'']];return self::$cache=array_replace_recursive($defaults,$data);}
 public static function get(string $path,$default=null){$value=self::all();foreach(explode('.',$path)as$part){if(!is_array($value)||!array_key_exists($part,$value))return$default;$value=$value[$part];}return$value;}
}
