<?php
declare(strict_types=1);

// Base XAMPP MySQL defaults — override secrets in git-ignored php-api/config.local.php or environment variables.
$base = [
    'db_host' => getenv('DB_HOST') ?: '127.0.0.1',
    'db_port' => (int)(getenv('DB_PORT') ?: 3306),
    'db_name' => getenv('DB_NAME') ?: 'ploijai_db',
    'db_user' => getenv('DB_USER') ?: 'root',
    'db_pass' => getenv('DB_PASS') !== false ? (string)getenv('DB_PASS') : '',
    'admin_passcode' => getenv('ADMIN_PASSCODE') ?: '',
    'ban_threshold' => 2,
    'queue_stale_sec' => 25,
    'room_grace_sec' => 60,
    'allowed_origins' => getenv('ALLOWED_ORIGINS') ?: 'http://localhost:5173,http://127.0.0.1:5173,http://localhost',
];

$localPath = __DIR__ . '/config.local.php';
if (is_file($localPath)) {
    $local = require $localPath;
    if (is_array($local)) {
        $base = array_merge($base, $local);
    }
}

return $base;
