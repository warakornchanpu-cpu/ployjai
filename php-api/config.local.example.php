<?php
declare(strict_types=1);

// Copy this file to php-api/config.local.php on your server (git-ignored)
// and fill in your production MySQL password and strong Admin passcode.
return [
    'db_host' => '127.0.0.1',
    'db_port' => 3306,
    'db_name' => 'ploijai_db',
    'db_user' => 'root',
    'db_pass' => '',
    'admin_passcode' => 'CHANGE-ME-TO-A-STRONG-RANDOM-SECRET',
    'allowed_origins' => 'https://your-domain.com',
];
