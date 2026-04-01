-- SQL Structure for Questionnaire App
-- Import this into your cPanel MySQL Database (via phpMyAdmin)

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

-- --------------------------------------------------------

--
-- Table structure for table `app_config`
--

CREATE TABLE `app_config` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `form_id` varchar(255) NOT NULL,
  `google_sheet_url` text DEFAULT NULL,
  `custom_api_url` varchar(255) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `app_config`
--

INSERT INTO `app_config` (`id`, `form_id`, `google_sheet_url`, `custom_api_url`, `title`, `description`) VALUES
(1, '1FAIpQLSdYcZ0aHMaT_By_8qOlPWjbaelXXnuriUHRPh2mrTBUqjcjIg', 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRoLLQaDff6ceEqvSAVZh1PCcUTYrT0rj6ZQKaRL4liwSxv863RrK3uaYHn2ArGJPB7kNhj69zI7p1x/pub?output=csv', 'https://pkkii.pendidikan.unair.ac.id/kuisioner/api.php', 'Kuisioner Mahasiswa', 'Silakan isi kuesioner ini untuk membantu kami dalam pengumpulan data mahasiswa.');

-- --------------------------------------------------------

--
-- Table structure for table `questions`
--

CREATE TABLE `questions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `config_id` int(11) NOT NULL DEFAULT 1,
  `question_id` varchar(100) NOT NULL,
  `type` enum('text','radio','checkbox','scale','select','number') NOT NULL,
  `label` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `options` text DEFAULT NULL, -- JSON formatted options
  `required` tinyint(1) NOT NULL DEFAULT 1,
  `google_entry_id` varchar(100) NOT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `config_id` (`config_id`),
  CONSTRAINT `questions_ibfk_1` FOREIGN KEY (`config_id`) REFERENCES `app_config` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

--
-- Dumping data for table `questions`
--

INSERT INTO `questions` (`config_id`, `question_id`, `type`, `label`, `google_entry_id`, `sort_order`, `options`) VALUES
(1, 'name', 'text', 'Nama', 'entry.1905335113', 1, NULL),
(1, 'nim', 'number', 'NIM', 'entry.392636919', 2, NULL),
(1, 'pdb_class', 'select', 'Kelas PDB', 'entry.1338669170', 3, '[]'),
(1, 'major', 'radio', 'Fakultas', 'entry.1231741282', 4, '["Kedokteran","Kedokteran Gigi","Hukum","Ekonomi dan Bisnis","Farmasi","Kedokteran Hewan","Ilmu Sosial dan Ilmu Politik","Sains dan Teknologi","Kesehatan Masyarakat","Psikologi","Ilmu Budaya","Keperawatan","Perikanan dan Kelautan","Vokasi","Teknologi Maju dan Multidisiplin","Ilmu Kesehatan, Kedokteran dan Ilmu Alam"]');

COMMIT;
