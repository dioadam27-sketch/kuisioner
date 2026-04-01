<?php
/**
 * Database Configuration
 * Keep this file secure and do not expose it to the public.
 */

$db_host = 'localhost';
$db_name = 'pkkiipendidikanu_kuisioner';
$db_user = 'pkkiipendidikanu_dioarsip';
$db_pass = '@Dioadam27';
$api_key = '112233'; // Security key matching the frontend admin password

try {
    $pdo = new PDO("mysql:host=$db_host;dbname=$db_name;charset=utf8", $db_user, $db_pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    // In production, log this error instead of echoing it to avoid leaking path info
    die(json_encode(["status" => "error", "message" => "Database connection failed."]));
}
?>
