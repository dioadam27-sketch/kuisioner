<?php
/**
 * API Bridge for Questionnaire App
 * Place this file on your cPanel server.
 * Configure your database details below.
 */

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

// --- DATABASE CONFIGURATION ---
// Fill these with your cPanel MySQL details
$db_host = 'localhost';
$db_user = 'pkkiipendidikanu_dioarsip';
$db_pass = '@Dioadam27';
$db_name = 'pkkiipendidikanu_kuisioner';
$api_key = '112233'; // Simple security key, must match with React app

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

try {
    $pdo = new PDO("mysql:host=$db_host;dbname=$db_name", $db_user, $db_pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Database connection failed: ' . $e->getMessage()]);
    exit;
}

$action = $_GET['action'] ?? '';

// 1. GET CONFIGURATION
if ($action === 'get_config') {
    try {
        // Get main config
        $stmt = $pdo->query("SELECT * FROM app_config LIMIT 1");
        $config = $stmt->fetch();

        if (!$config) {
            echo json_encode(['status' => 'error', 'message' => 'Configuration not found in database. Please import SQL first.']);
            exit;
        }

        // Get questions
        $stmt = $pdo->prepare("SELECT * FROM questions WHERE config_id = ? ORDER BY sort_order ASC");
        $stmt->execute([$config['id']]);
        $questions = $stmt->fetchAll();

        // Format questions
        $formattedQuestions = [];
        foreach ($questions as $q) {
            $formattedQuestions[] = [
                'id' => $q['question_id'],
                'type' => $q['type'],
                'label' => $q['label'],
                'description' => $q['description'],
                'options' => $q['options'] ? json_decode($q['options']) : null,
                'required' => (bool)$q['required'],
                'googleEntryId' => $q['google_entry_id']
            ];
        }

        $response = [
            'status' => 'success',
            'data' => [
                'formId' => $config['form_id'],
                'googleSheetUrl' => $config['google_sheet_url'],
                'customApiUrl' => $config['custom_api_url'] ?: 'https://pkkii.pendidikan.unair.ac.id/kuisioner/api.php',
                'title' => $config['title'],
                'description' => $config['description'],
                'questions' => $formattedQuestions
            ]
        ];

        echo json_encode($response);
    } catch (Exception $e) {
        echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
    }
}

// 2. SAVE CONFIGURATION
else if ($action === 'save_config' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        echo json_encode(['status' => 'error', 'message' => 'Invalid JSON input']);
        exit;
    }

    // Simple API Key check
    $provided_key = $_GET['api_key'] ?? '';
    if ($provided_key !== $api_key) {
        echo json_encode(['status' => 'error', 'message' => 'Unauthorized: Invalid API Key']);
        exit;
    }

    try {
        $pdo->beginTransaction();

        // Update main config (or insert if not exists)
        $stmt = $pdo->prepare("SELECT id FROM app_config WHERE id = 1");
        $stmt->execute();
        if ($stmt->fetch()) {
            $stmt = $pdo->prepare("UPDATE app_config SET 
                form_id = ?, 
                google_sheet_url = ?, 
                custom_api_url = ?, 
                title = ?, 
                description = ? 
                WHERE id = 1");
            $stmt->execute([
                $input['formId'],
                $input['googleSheetUrl'],
                $input['customApiUrl'],
                $input['title'],
                $input['description']
            ]);
        } else {
            $stmt = $pdo->prepare("INSERT INTO app_config 
                (id, form_id, google_sheet_url, custom_api_url, title, description) 
                VALUES (1, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $input['formId'],
                $input['googleSheetUrl'],
                $input['customApiUrl'],
                $input['title'],
                $input['description']
            ]);
        }

        // Clear old questions
        $pdo->exec("DELETE FROM questions WHERE config_id = 1");

        // Insert new questions
        $stmt = $pdo->prepare("INSERT INTO questions 
            (config_id, question_id, type, label, description, options, required, google_entry_id, sort_order) 
            VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)");

        foreach ($input['questions'] as $index => $q) {
            $stmt->execute([
                $q['id'],
                $q['type'],
                $q['label'],
                $q['description'] ?? null,
                isset($q['options']) ? json_encode($q['options']) : null,
                $q['required'] ? 1 : 0,
                $q['googleEntryId'],
                $index
            ]);
        }

        $pdo->commit();
        echo json_encode(['status' => 'success', 'message' => 'Configuration saved successfully']);
    } catch (Exception $e) {
        $pdo->rollBack();
        echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
    }
}

else {
    echo json_encode(['status' => 'error', 'message' => 'Invalid action or request method']);
}
