const express = require('express');
const { run, get, all } = require('../db/database');
const router = express.Router();

// Get wagers for a user
router.get('/user/:userId', async (req, res) => {
  try {
    const wagers = await all(
      `SELECT w.*, g.team_a, g.team_b, g.date, g.time, g.status 
       FROM wagers w 
       JOIN games g ON w.game_id = g.id 
       WHERE w.user_id = ? 
       ORDER BY g.date DESC`,
      [req.params.userId]
    );
    res.json(wagers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get wagers for a game
router.get('/game/:gameId', async (req, res) => {
  try {
    const wagers = await all(
      `SELECT w.*, u.username FROM wagers w 
       JOIN users u ON w.user_id = u.id 
       WHERE w.game_id = ?`,
      [req.params.gameId]
    );
    res.json(wagers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Place a wager
router.post('/', async (req, res) => {
  try {
    const { user_id, game_id, amount, team_picked } = req.body;

    if (!user_id || !game_id || !amount || !team_picked) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user has enough peels
    const user = await get('SELECT peels FROM users WHERE id = ?', [user_id]);
    if (!user || user.peels < amount) {
      return res.status(400).json({ error: 'Insufficient peels' });
    }

    // Check if game is still upcoming
    const game = await get('SELECT status FROM games WHERE id = ?', [game_id]);
    if (game.status !== 'upcoming') {
      return res.status(400).json({ error: 'Game is not accepting wagers' });
    }

    // Deduct peels from user
    await run('UPDATE users SET peels = peels - ? WHERE id = ?', [amount, user_id]);

    // Create wager
    const result = await run(
      'INSERT INTO wagers (user_id, game_id, amount, team_picked) VALUES (?, ?, ?, ?)',
      [user_id, game_id, amount, team_picked]
    );

    res.status(201).json({ id: result.lastID, message: 'Wager placed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
