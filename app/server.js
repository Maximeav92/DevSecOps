
const express = require('express');
const path = require('path');
const os = require('os');
const pool = require('./db');

const app = express();
const port = Number(process.env.APP_PORT);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Liveness probe
app.get('/healthz', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

// Readiness probe
app.get('/readyz', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.status(200).json({ status: 'ready' });
    } catch {
        res.status(503).json({ status: 'not ready' });
    }
});

// Informations sur le Pod
app.get('/api/info', (req, res) => {
    res.json({
        hostname: process.env.HOSTNAME || os.hostname()
    });
});

// READ - Toutes les tâches
app.get('/api/tasks', async (req, res) => {
    const result = await pool.query(
        'SELECT * FROM tasks ORDER BY id'
    );

    res.json(result.rows);
});

// READ - Une tâche
app.get('/api/tasks/:id', async (req, res) => {
    const result = await pool.query(
        'SELECT * FROM tasks WHERE id = $1',
        [req.params.id]
    );

    if (!result.rows.length) {
        return res.status(404).json({
            error: 'Tâche introuvable'
        });
    }

    res.json(result.rows[0]);
});

// CREATE
app.post('/api/tasks', async (req, res) => {
    const { titre } = req.body;

    if (
        typeof titre !== 'string' ||
        !titre.trim() ||
        titre.trim().length > 255
    ) {
        return res.status(400).json({
            error: 'Titre invalide'
        });
    }

    const result = await pool.query(
        `INSERT INTO tasks (titre, terminee)
         VALUES ($1, false)
         RETURNING *`,
        [titre.trim()]
    );

    res.status(201).json(result.rows[0]);
});

// UPDATE
app.put('/api/tasks/:id', async (req, res) => {
    const { titre, terminee } = req.body;

    if (
        typeof titre !== 'string' ||
        !titre.trim() ||
        titre.trim().length > 255 ||
        typeof terminee !== 'boolean'
    ) {
        return res.status(400).json({
            error: 'Données invalides'
        });
    }

    const result = await pool.query(
        `UPDATE tasks
         SET titre = $1, terminee = $2
         WHERE id = $3
         RETURNING *`,
        [titre.trim(), terminee, req.params.id]
    );

    if (!result.rows.length) {
        return res.status(404).json({
            error: 'Tâche introuvable'
        });
    }

    res.json(result.rows[0]);
});

// DELETE
app.delete('/api/tasks/:id', async (req, res) => {
    const result = await pool.query(
        'DELETE FROM tasks WHERE id = $1 RETURNING id',
        [req.params.id]
    );

    if (!result.rows.length) {
        return res.status(404).json({
            error: 'Tâche introuvable'
        });
    }

    res.status(204).send();
});

// Gestion des erreurs
app.use((err, req, res, next) => {
    console.error(err.message);

    res.status(500).json({
        error: 'Erreur interne du serveur'
    });
});

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('APP_PORT invalide ou absent');
}

app.listen(port, '0.0.0.0', () => {
    console.log(`TaskBoard démarré sur le port ${port}`);
});
