-- Database Schema for StudentPulse
-- Import this into your MySQL database via phpMyAdmin in cPanel

CREATE TABLE IF NOT EXISTS responses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    form_id VARCHAR(255),
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS response_data (
    id INT AUTO_INCREMENT PRIMARY KEY,
    response_id INT,
    question_label TEXT,
    answer TEXT,
    FOREIGN KEY (response_id) REFERENCES responses(id) ON DELETE CASCADE
);
