<?php
require_once __DIR__.'/session_helper.php';
header('Cache-Control: private, no-store');
if(empty($_SESSION['user_id'])){http_response_code(401);exit('<p>შესასვლელად გამოიყენე შენი Inclusive Map-ის ანგარიში. / Please sign in with your Inclusive Map account.</p>');}
$formRoot=is_dir(dirname(__DIR__).'/verify.inclusivemap.app')?dirname(__DIR__).'/verify.inclusivemap.app':dirname(__DIR__).'/verify';
ob_start();require $formRoot.'/index.php';$html=ob_get_clean();
$html=preg_replace('~<(?:script|link)\b[^>]*(?:api\.mapbox\.com|auth-ui\.js)[^>]*>(?:</script>)?~','',$html);
$inline=($_GET['inline']??'')==='1';
$html=str_replace('src="button-feedback.js?', 'src="/assets/js/button-feedback.js?', $html);
$html=str_replace(['class="auth-gated"','asset.php?','verify.css?v=','verify.js?v='],[($inline?'class="site-contribution inline-contribution" data-in-site="1" data-inline="1"':'class="site-contribution" data-in-site="1"'),'/accessibility-contribution-asset.php?','/assets/css/accessibility-contribution.css?v=','/assets/js/accessibility-contribution.js?v='],$html);
header('X-Frame-Options: SAMEORIGIN');header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; font-src 'self'; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'");
echo $html;
