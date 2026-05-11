const express = require('express');
const { run, get, all } = require('../db/database');
const router = express.Router();

// Get user by ID
router.get('/:id', async (req, res) => {
  try {
    const user = await get('SELECT id, username, peels, is_admin FROM users WHERE id = ?', [req.params.id]);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get user by username
router.get('/username/:username', async (req, res) => {
  try {
    const user = await get('SELECT id, username, peels, is_admin FROM users WHERE username = ?', [req.params.username]);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create/register user
router.post('/', async (req, res) => {
  try {
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }

    const result = await run(
      'INSERT INTO users (username, peels) VALUES (?, 100)',
      [username]
    );

    res.status(201).json({ id: result.lastID, username, peels: 100 });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      res.status(400).json({ error: 'Username already exists' });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

// Get all users (for leaderboard)
router.get('/', async (req, res) => {
  try {
    const users = await all('SELECT id, username, peels FROM users ORDER BY peels DESC');
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Make user admin
router.patch('/:id/admin', async (req, res) => {
  try {
    await run('UPDATE users SET is_admin = 1 WHERE id = ?', [req.params.id]);
    res.json({ message: 'User set as admin' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
