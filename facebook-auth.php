<?php
// Facebook Login has been retired.
header('Cache-Control: no-store');
http_response_code(410);
header('Content-Type: text/plain; charset=utf-8');
echo 'Facebook Login is no longer available. Please use email or Google sign-in.';
