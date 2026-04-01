<?php
/**
 * StudentPulse API for cPanel (PHP/MySQL)
 * Place this file on your server (e.g., /public_html/api.php)
 * Ensure config.php is in the same directory or adjust the path.
 */

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

// --- INCLUDE CONFIGURATION ---
require_once 'config.php';

// --- PROCESS REQUEST ---
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    die(json_encode(["status" => "error", "message" => "Invalid input"]));
}

// Check API Key
if (!isset($input['api_key']) || $input['api_key'] !== $api_key) {
    // Allow GET requests with api_key in query param for stats
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['api_key']) && $_GET['api_key'] === $api_key) {
        $input = $_GET;
    } else {
        die(json_encode(["status" => "error", "message" => "Unauthorized"]));
    }
}

// Handle GET request for stats
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($input['action']) && $input['action'] === 'get_stats') {
    try {
        $form_id = $input['form_id'] ?? 'default';

        // 1. Total Respondents
        $stmtTotal = $pdo->prepare("SELECT COUNT(*) FROM responses WHERE form_id = ?");
        $stmtTotal->execute([$form_id]);
        $total = $stmtTotal->fetchColumn();

        // 2. Faculty Distribution (assuming label is 'Fakultas')
        $stmtFaculty = $pdo->prepare("
            SELECT answer, COUNT(*) as count 
            FROM response_data rd
            JOIN responses r ON rd.response_id = r.id
            WHERE r.form_id = ? AND rd.question_label = 'Fakultas'
            GROUP BY answer
            ORDER BY count DESC
        ");
        $stmtFaculty->execute([$form_id]);
        $facultyStats = $stmtFaculty->fetchAll(PDO::FETCH_ASSOC);

        // 3. PDB Class Distribution (assuming label is 'Kelas PDB')
        $stmtClass = $pdo->prepare("
            SELECT answer, COUNT(*) as count 
            FROM response_data rd
            JOIN responses r ON rd.response_id = r.id
            WHERE r.form_id = ? AND rd.question_label = 'Kelas PDB'
            GROUP BY answer
            ORDER BY answer ASC
        ");
        $stmtClass->execute([$form_id]);
        $classStats = $stmtClass->fetchAll(PDO::FETCH_ASSOC);

        // 4. Recent Responses (Limit 50)
        $stmtRecent = $pdo->prepare("
            SELECT r.id, r.created_at, 
                   MAX(CASE WHEN rd.question_label = 'Nama' THEN rd.answer END) as nama,
                   MAX(CASE WHEN rd.question_label = 'NIM' THEN rd.answer END) as nim,
                   MAX(CASE WHEN rd.question_label = 'Kelas PDB' THEN rd.answer END) as kelas,
                   MAX(CASE WHEN rd.question_label = 'Fakultas' THEN rd.answer END) as fakultas
            FROM responses r
            JOIN response_data rd ON r.id = rd.response_id
            WHERE r.form_id = ?
            GROUP BY r.id
            ORDER BY r.created_at DESC
            LIMIT 50
        ");
        $stmtRecent->execute([$form_id]);
        $recentResponses = $stmtRecent->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            "status" => "success",
            "data" => [
                "total" => $total,
                "faculty" => $facultyStats,
                "classes" => $classStats,
                "recent" => $recentResponses
            ]
        ]);
        exit;
    } catch (PDOException $e) {
        die(json_encode(["status" => "error", "message" => "Database error: " . $e->getMessage()]));
    }
}

try {
    // Check for duplicate NIM
    $nim = null;
    foreach ($input['answers'] as $label => $answer) {
        // Check for "NIM" label (case-insensitive)
        if (strcasecmp($label, 'NIM') === 0) {
            $nim = $answer;
            break;
        }
    }

    if ($nim) {
        $stmtCheck = $pdo->prepare("
            SELECT COUNT(*) FROM response_data rd
            JOIN responses r ON rd.response_id = r.id
            WHERE r.form_id = ? AND rd.question_label = 'NIM' AND rd.answer = ?
        ");
        $stmtCheck->execute([$input['form_id'] ?? 'default', $nim]);
        if ($stmtCheck->fetchColumn() > 0) {
            die(json_encode(["status" => "error", "message" => "NIM $nim sudah pernah mengisi kuesioner ini."]));
        }
    }

    $pdo->beginTransaction();

    // Insert main response
    $stmt = $pdo->prepare("INSERT INTO responses (form_id) VALUES (?)");
    $stmt->execute([$input['form_id'] ?? 'default']);
    $response_id = $pdo->lastInsertId();

    // Insert answers
    $stmtData = $pdo->prepare("INSERT INTO response_data (response_id, question_label, answer) VALUES (?, ?, ?)");
    
    foreach ($input['answers'] as $label => $answer) {
        $final_answer = is_array($answer) ? implode(", ", $answer) : $answer;
        $stmtData->execute([$response_id, $label, $final_answer]);
    }

    $pdo->commit();
    echo json_encode(["status" => "success", "message" => "Response saved", "id" => $response_id]);

} catch (Exception $e) {
    $pdo->rollBack();
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
?>
