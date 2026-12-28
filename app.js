    require('dotenv').config();

    const express = require('express');
    const db = require('./config/database');

    const app = express();
    const PORT = process.env.PORT || 3000;

    app.use(express.json());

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

    app.listen(PORT, () => {
        console.log(`Server berjalan di http://localhost:${PORT}`);
    });