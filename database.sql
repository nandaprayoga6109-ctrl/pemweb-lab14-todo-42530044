CREATE DATABASE IF NOT EXISTS db_todo_lab14;

USE db_todo_lab14;

CREATE TABLE IF NOT EXISTS tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,

    category ENUM(
        'Kuliah',
        'Praktikum',
        'Proyek UAS',
        'Pribadi'
    ) NOT NULL DEFAULT 'Kuliah',

    priority ENUM(
        'Tinggi',
        'Sedang',
        'Rendah'
    ) NOT NULL DEFAULT 'Sedang',

    due_date DATE,
    is_done TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);