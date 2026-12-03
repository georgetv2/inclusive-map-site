<?php
define('IV_ASSET_ENDPOINT','/accessibility-contribution-asset.php');
$root=is_dir(dirname(__DIR__).'/verify.inclusivemap.app')?dirname(__DIR__).'/verify.inclusivemap.app':dirname(__DIR__).'/verify';
require $root.'/asset.php';
