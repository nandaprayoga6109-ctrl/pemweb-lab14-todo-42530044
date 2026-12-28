
require('dotenv').config();

const express = require('express');
const db = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

// TEST KONEKSI DATABASE
app.get('/test-db', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT 1 AS hasil');

        res.json({
            success: true,
            message: 'Koneksi database berhasil!',
            data: rows
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Koneksi database gagal.'
        });
    }
});

// GET SEMUA TASK
app.get('/api/tasks', async (req, res) => {
    try {
        const [tasks] = await db.query(
            'SELECT * FROM tasks ORDER BY created_at DESC'
        );

        res.json({ success: true, data: tasks });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Gagal mengambil data task.'
        });
    }
});

// GET TASK BERDASARKAN ID
app.get('/api/tasks/:id', async (req, res) => {
    try {
        const [tasks] = await db.query(
            'SELECT * FROM tasks WHERE id = ?',
            [req.params.id]
        );

        if (tasks.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Task tidak ditemukan.'
            });
        }

        res.json({ success: true, data: tasks[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Gagal mengambil task.'
        });
    }
});

// POST TAMBAH TASK
app.post('/api/tasks', async (req, res) => {
    try {
        const { title, category, priority, due_date } = req.body;

        const [result] = await db.query(
            `INSERT INTO tasks (title, category, priority, due_date)
             VALUES (?, ?, ?, ?)`,
            [title, category, priority, due_date || null]
        );

        res.status(201).json({
            success: true,
            message: 'Task berhasil ditambahkan.',
            id: result.insertId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Gagal menambahkan task.'
        });
    }
});

// PUT UPDATE TASK
app.put('/api/tasks/:id', async (req, res) => {
    try {
        const { title, category, priority, due_date, is_done } = req.body;

        const [result] = await db.query(
            `UPDATE tasks
             SET title = ?, category = ?, priority = ?, due_date = ?, is_done = ?
             WHERE id = ?`,
            [title, category, priority, due_date || null, is_done, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Task tidak ditemukan.'
            });
        }

        res.json({
            success: true,
            message: 'Task berhasil diperbarui.'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Gagal memperbarui task.'
        });
    }
});

// DELETE TASK
app.delete('/api/tasks/:id', async (req, res) => {
    try {
        const [result] = await db.query(
            'DELETE FROM tasks WHERE id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Task tidak ditemukan.'
            });
        }

        res.json({
            success: true,
            message: 'Task berhasil dihapus.'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Gagal menghapus task.'
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});
