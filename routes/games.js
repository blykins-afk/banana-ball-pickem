const express = require('express');
const { run, get, all } = require('../db/database');
const router = express.Router();

// Get all games
router.get('/', async (req, res) => {
  try {
    const games = await all('SELECT * FROM games ORDER BY date DESC');
    res.json(games);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single game
router.get('/:id', async (req, res) => {
  try {
    const game = await get('SELECT * FROM games WHERE id = ?', [req.params.id]);
    res.json(game);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create game (admin only)
router.post('/', async (req, res) => {
  try {
    const { date, time, team_a, team_b, payout_multiplier, stats } = req.body;
    
    if (!date || !time || !team_a || !team_b || !payout_multiplier) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await run(
      'INSERT INTO games (date, time, team_a, team_b, payout_multiplier, stats) VALUES (?, ?, ?, ?, ?, ?)',
      [date, time, team_a, team_b, payout_multiplier, stats || '']
    );

    res.status(201).json({ id: result.lastID, message: 'Game created' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mark game as finished with winner
router.patch('/:id/finish', async (req, res) => {
  try {
    const { winner } = req.body;
    const gameId = req.params.id;

    if (!winner) {
      return res.status(400).json({ error: 'Winner is required' });
    }

    // Update game status
    await run(
      'UPDATE games SET status = ?, winner = ? WHERE id = ?',
      ['finished', winner, gameId]
    );

    // Get all wagers for this game
    const wagers = await all(
      'SELECT w.*, u.id as user_id FROM wagers w JOIN users u ON w.user_id = u.id WHERE w.game_id = ?',
      [gameId]
    );

    // Get game details for multiplier
    const game = await get('SELECT payout_multiplier FROM games WHERE id = ?', [gameId]);

    // Process each wager
    for (let wager of wagers) {
      let result = 'lost';
      let payout = 0;

      if (wager.team_picked === winner) {
        result = 'won';
        payout = Math.floor(wager.amount * game.payout_multiplier);
        // Add payout to user's peels
        await run(
          'UPDATE users SET peels = peels + ? WHERE id = ?',
          [payout, wager.user_id]
        );
      } else {
        // User already lost the amount when they wagered, no additional action needed
        payout = 0;
      }

      // Update wager with result
      await run(
        'UPDATE wagers SET result = ?, payout = ? WHERE id = ?',
        [result, payout, wager.id]
      );
    }

    res.json({ message: 'Game finished and payouts processed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
