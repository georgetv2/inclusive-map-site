<?php
require_once __DIR__.'/SiteSettings.php';
final class MapsManagedContent {
 public static function begin(string $slug): void {
  ob_start(static function (string $html) use ($slug): string {
   $lang=(isset($_GET['lang'])&&$_GET['lang']==='en')?'en':'ge';
   $settings=MapsSiteSettings::all(); $content=$settings['managed_pages'][$slug][$lang]??null;
   if (is_string($content)) {
    if ($slug==='business') {
     $form=''; if (preg_match('/<form\b[^>]*id="business-request-form"[\s\S]*?<\/form>/i',$html,$match)) $form=$match[0];
     if ($form!==''&&substr_count($content,'{{business_form}}')===1) $html=preg_replace_callback('/(<main\b[^>]*>)[\s\S]*?(<\/main>)/i',static function($m)use($content,$form){return $m[1].str_replace('{{business_form}}',$form,$content).$m[2];},$html,1);
    } else $html=preg_replace_callback('/(<article class="legal-content">)[\s\S]*?(<\/article>)/i',static function($m)use($content){return $m[1].$content.$m[2];},$html,1);
   }
   $title=$settings['managed_page_meta'][$slug][$lang]['title']??'';
   if ($title!=='') $html=preg_replace_callback('/<title>[\s\S]*?<\/title>/i',static function()use($title){return '<title>'.htmlspecialchars($title,ENT_QUOTES,'UTF-8').'</title>';},$html,1);
   $design=$settings['managed_ui']['design']??[];
   foreach(['info_logo'=>'biz-logo','info_banner'=>'site-info-banner']as$key=>$class){$url=$design[$key]??'';if(is_string($url)&&$url!=='')$html=preg_replace_callback($class==='biz-logo'?'#(<a class="biz-logo"[^>]*><img src=")[^"]*#':'#(<img class="site-info-banner" src=")[^"]*#',static function($m)use($url){return $m[1].htmlspecialchars($url,ENT_QUOTES,'UTF-8');},$html);}
   $ui=['copy'=>$settings['managed_ui']['copy']??[]];
   $extra='<style>'.self::css($settings).'</style><script>window.siteConfig={managed_ui:'.json_encode($ui,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_UNESCAPED_UNICODE).'}</script><script src="/assets/js/managed-controls.js?v='.filemtime(dirname(__DIR__,2).'/assets/js/managed-controls.js').'" defer></script>';
   $html=str_replace('</head>',$extra.'</head>',$html);
   return $html;
  });
 }
 public static function css(array $settings): string {
  $d=$settings['managed_ui']['design']??[]; $css=(string)($d['custom_css']??'');
  foreach (['text_color'=>'#drawer-view-places,#place-details-overlay,.apple-rail','muted_color'=>'#drawer-view-places .place-address,#place-details-overlay .place-details-address','button_color'=>'#drawer-view-places button,#place-details-overlay button','panel_color'=>'#drawer-view-places,#place-details-overlay'] as $key=>$selector) {
   $v=$d[$key]??''; if (preg_match('/^#[a-fA-F0-9]{6}$/',(string)$v)) $css.=$selector.'{'.($key==='panel_color'?'background-color':'color').':'.$v.'!important}';
  }
  foreach(['mission_open_color'=>'.request-marker:not(.accepted):not(.offered):not(.completed)','mission_offered_color'=>'.request-marker.offered','mission_confirmed_color'=>'.request-marker.accepted','mission_completed_color'=>'.request-marker.completed']as$key=>$selector){$v=$d[$key]??'';if(preg_match('/^#[a-fA-F0-9]{6}$/',(string)$v))$css.=$selector.'{color:'.$v.'!important}';}
  return str_replace('<','',(string)$css);
 }
}
