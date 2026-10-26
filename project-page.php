<?php
// Reuse project data, permissions and forms on a standalone detail page.
$_GET['embed'] = '1';
ob_start();
require __DIR__ . '/projects.php';
$projectPageHtml = ob_get_clean();
$projectPageHtml = str_replace('class="cp-embedded"', 'class="cp-project-page"', $projectPageHtml);
$projectPageHtml = str_replace('target="_top"', '', $projectPageHtml);
echo $projectPageHtml;
