const db = require('../config/database');

// Mengambil semua task
const getAllTasks = async () => {
    const [rows] = await db.query(
        'SELECT * FROM tasks ORDER BY created_at DESC'
    );

    return rows;
};

// Menambahkan task
const createTask = async (task) => {
    const { title, category, priority, due_date } = task;

    const [result] = await db.query(
        `INSERT INTO tasks
        (title, category, priority, due_date)
        VALUES (?, ?, ?, ?)`,
        [title, category, priority, due_date]
    );

    return result;
};

module.exports = {
    getAllTasks,
    createTask
};