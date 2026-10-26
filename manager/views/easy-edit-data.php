<?php
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit; }
$easyPlaces=[];
foreach($places as $place) $easyPlaces[]=['id'=>(string)$place['id'],'label'=>trim(($place['titleGE']??'').' · '.($place['addressGE']??'')),'lat'=>$place['lat']??null,'lng'=>$place['lng']??null];
?>
<script type="application/json" id="manager-easy-data"><?= json_encode(['places'=>$easyPlaces],JSON_UNESCAPED_UNICODE|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT) ?></script>
