<?php
$_GET['place'] = $_GET['id'] ?? ($_GET['place'] ?? '');
require __DIR__ . '/search-v2.php';
