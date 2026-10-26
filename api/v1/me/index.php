<?php declare(strict_types=1); require dirname(__DIR__)."/_bootstrap.php"; api_require_method("GET"); $u=api_require_user(); api_response(["ok"=>true,"user"=>$u,"server_time"=>gmdate(DATE_ATOM)]);
