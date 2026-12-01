<?php
declare(strict_types=1);

// XAMPP MySQL default configuration — override via environment variables in production.
return [
    'db_host' => getenv('DB_HOST') ?: '127.0.0.1',
    'db_port' => (int)(getenv('DB_PORT') ?: 3306),
    'db_name' => getenv('DB_NAME') ?: 'ploijai_db',
    'db_user' => getenv('DB_USER') ?: 'root',
    'db_pass' => getenv('DB_PASS') !== false ? (string)getenv('DB_PASS') : '',
    'admin_passcode' => getenv('ADMIN_PASSCODE') ?: 'ploijai-admin-2026',
    'ban_threshold' => 2,
    'queue_stale_sec' => 25,
    'room_grace_sec' => 60,
    'allowed_origins' => getenv('ALLOWED_ORIGINS') ?: 'http://localhost:5173,http://127.0.0.1:5173,http://localhost',
];
