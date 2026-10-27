<?php
require_once __DIR__ . '/db_bridge.php';
/**
 * Inclusion Hub Email Helper
 */

// SMTP credentials are stored outside the web root, or supplied through the environment.
$smtpConfigPath = dirname(__DIR__) . '/.inclusive_map_smtp.php';
$smtpConfig = is_file($smtpConfigPath) ? require $smtpConfigPath : [];
if (!is_array($smtpConfig)) $smtpConfig = [];
define('USE_SMTP_AUTH', true);
define('SMTP_HOST', (string)($smtpConfig['host'] ?? (getenv('SMTP_HOST') ?: '')));
define('SMTP_PORT', (int)($smtpConfig['port'] ?? 465));
define('SMTP_USER', (string)($smtpConfig['user'] ?? (getenv('SMTP_USER') ?: '')));
define('SMTP_PASS', (string)($smtpConfig['password'] ?? (getenv('SMTP_PASS') ?: '')));
define('SMTP_SECURE', (string)($smtpConfig['secure'] ?? 'ssl'));
unset($smtpConfig, $smtpConfigPath);

function send_system_email($to, $subject, $messageHtml) {
    if (empty($to)) return false;
    $messageHtml = maps_email_branding($messageHtml);
    
    $fromName = "Inclusive Map";
    $fromEmail = "noreply@inclusivemap.app";
    
    // Set headers for HTML email
    $headers = "MIME-Version: 1.0" . "\r\n";
    $headers .= "Content-type:text/html;charset=UTF-8" . "\r\n";
    $headers .= "From: " . $fromName . " <" . $fromEmail . ">" . "\r\n";
    $headers .= "Reply-To: " . $fromEmail . "\r\n";
    $headers .= "X-Mailer: PHP/" . phpversion() . "\r\n";
    
    if (USE_SMTP_AUTH) {
        if (SMTP_HOST === '' || SMTP_USER === '' || SMTP_PASS === '') {
            error_log('SMTP configuration unavailable');
            return false;
        }
        return send_via_smtp_socket($to, $subject, $messageHtml, $fromEmail, $fromName);
    } else {
        // Option 1: Native PHP mail() - works out of the box on cPanel/Apache hosts
        return mail($to, $subject, $messageHtml, $headers);
    }
}

function maps_sync_email_templates() {
    return MapsStore::read('email_templates.json');
}

// Refresh only our legacy logo; keep administrator-edited email copy intact.
function maps_email_branding($html) {
    return preg_replace_callback(
        '~<img\b[^>]*\bsrc\s*=\s*([\'"])https://(?:www\.)?inclusivemap\.app/images/(?:logo_email\.png|logo_maps_light\.png)(?:\?[^\'"]*)?\1[^>]*>~i',
        static function () {
            return '<img src="https://inclusivemap.app/images/logo-email-heart-20261014.png" width="220" height="74" alt="Inclusive Map" style="display:block;width:220px;max-width:100%;height:auto;border:0">';
        },
        (string)$html
    );
}

function maps_email_layout($title, $content) {
    $title = htmlspecialchars($title, ENT_QUOTES, 'UTF-8');
    return '<div style="background:#f4f7fb;padding:28px 12px;font-family:Arial,Helvetica,sans-serif;color:#18233c"><div style="max-width:580px;margin:0 auto;background:#fff;border:1px solid #e1e8f1;border-radius:16px;overflow:hidden"><div style="padding:26px 30px;border-bottom:1px solid #edf1f6"><img src="https://inclusivemap.app/images/logo-email-heart-20261014.png" width="220" height="74" alt="Inclusive Map" style="display:block;width:220px;height:auto;border:0"></div><div style="padding:28px 30px"><h1 style="font-size:23px;color:#13234e">' . $title . '</h1>' . $content . '<p style="margin-top:24px"><a href="https://inclusivemap.app/" style="display:inline-block;padding:13px 20px;border-radius:10px;background:#2446aa;color:#fff;text-decoration:none;font-weight:bold">რუკის გახსნა</a></p></div><div style="padding:18px 30px;color:#64748b;font-size:12px;border-top:1px solid #edf1f6">Inclusive Map · ინკლუზიური ჰაბი</div></div></div>';
}

function send_templated_email($to, $templateName, $placeholders) {
    $subject = "Inclusive Map";
    $body = "";
    $templates = maps_sync_email_templates();
    if (isset($templates[$templateName])) {
        $subject = $templates[$templateName]['subject'] ?? $subject;
        $body = $templates[$templateName]['body'] ?? '';
    }
    
    // Default placeholders
    $placeholders['year'] = date('Y');
    
    // Replace placeholders in body and subject
    foreach ($placeholders as $key => $val) {
        $body = str_replace('{' . $key . '}', $val, $body);
        $subject = str_replace('{' . $key . '}', $val, $subject);
    }
    
    return send_system_email($to, $subject, $body);
}

/**
 * Helper to look up user data by ID
 */
function get_user_by_id($userId) {
    $usersFile = (function_exists('get_data_dir') ? get_data_dir() : __DIR__) . '/users.json';
    $users = json_decode(maps_read($usersFile), true) ?? [];
    foreach ($users as $u) {
        if ($u['id'] === $userId) {
            return $u;
        }
    }
    return null;
}

/**
 * Lightweight socket-based SMTP client for authenticated SMTP (SSL/TLS).
 */
function send_via_smtp_socket($to, $subject, $messageHtml, $fromEmail, $fromName) {
    $host = (SMTP_SECURE === 'ssl' ? 'ssl://' : '') . SMTP_HOST;
    $port = SMTP_PORT;
    
    $socket = @fsockopen($host, $port, $errno, $errstr, 15);
    if (!$socket) {
        error_log("SMTP Connection failed: $errstr ($errno)");
        return false;
    }
    
    // Helper function inside scope
    $read_response = function($socket, $expected) {
        $response = "";
        while ($str = fgets($socket, 515)) {
            $response .= $str;
            if (substr($str, 3, 1) == " ") break;
        }
        if (intval(substr($response, 0, 3)) !== $expected) {
            error_log("SMTP Error: Expected $expected, got: " . trim($response));
            return false;
        }
        return true;
    };
    
    if (!$read_response($socket, 220)) return false;
    
    $serverName = $_SERVER['SERVER_NAME'] ?? 'inclusivemap.app';
    fwrite($socket, "EHLO " . $serverName . "\r\n");
    if (!$read_response($socket, 250)) return false;
    
    if (SMTP_SECURE === 'tls') {
        fwrite($socket, "STARTTLS\r\n");
        if (!$read_response($socket, 220)) return false;
        stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT);
        fwrite($socket, "EHLO " . $serverName . "\r\n");
        if (!$read_response($socket, 250)) return false;
    }
    
    // Login
    fwrite($socket, "AUTH LOGIN\r\n");
    if (!$read_response($socket, 334)) return false;
    
    fwrite($socket, base64_encode(SMTP_USER) . "\r\n");
    if (!$read_response($socket, 334)) return false;
    
    fwrite($socket, base64_encode(SMTP_PASS) . "\r\n");
    if (!$read_response($socket, 235)) return false;
    
    // Envelope
    fwrite($socket, "MAIL FROM: <" . SMTP_USER . ">\r\n");
    if (!$read_response($socket, 250)) return false;
    
    fwrite($socket, "RCPT TO: <$to>\r\n");
    if (!$read_response($socket, 250)) return false;
    
    // Data
    fwrite($socket, "DATA\r\n");
    if (!$read_response($socket, 354)) return false;
    
    $headers = "MIME-Version: 1.0\r\n";
    $headers .= "Content-type: text/html; charset=UTF-8\r\n";
    $headers .= "Content-Transfer-Encoding: base64\r\n";
    $headers .= "Subject: =?UTF-8?B?" . base64_encode($subject) . "?=\r\n";
    $headers .= "To: <$to>\r\n";
    $headers .= "From: =?UTF-8?B?" . base64_encode($fromName) . "?= <$fromEmail>\r\n";
    $headers .= "Date: " . date('r') . "\r\n";
    
    fwrite($socket, $headers . "\r\n" . chunk_split(base64_encode($messageHtml), 76, "\r\n") . ".\r\n");
    if (!$read_response($socket, 250)) return false;
    
    fwrite($socket, "QUIT\r\n");
    fclose($socket);
    return true;
}
