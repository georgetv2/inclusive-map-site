<?php
$_GET['view']=($_GET['tab']??'')==='register'?'register':'auth';
require __DIR__.'/app-v2.php';
