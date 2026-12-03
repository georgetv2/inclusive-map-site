<?php
require dirname(__DIR__,2).'/_bootstrap.php';
api_require_method('POST');
$user = api_require_user();
api_revoke_current_token();
imv_end_session($cookieDomain);
maps_security_audit('logout', 'mobile_api', 'completed', (string)$user['id']);
api_response(['ok'=>true]);
