const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Initialize SQLite database
const db = new sqlite3.Database('./pickem.db', (err) => {
  if (err) console.error(err);
  else console.log('Connected to SQLite database');
});

// Create tables if they don't exist
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      peels INTEGER DEFAULT 100,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team1 TEXT NOT NULL,
      team2 TEXT NOT NULL,
      game_date DATETIME NOT NULL,
      payout_multiplier REAL NOT NULL,
      stats TEXT,
      winner TEXT,
      status TEXT DEFAULT 'open',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS wagers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      game_id INTEGER NOT NULL,
      team_wagered TEXT NOT NULL,
      amount INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      payout INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(game_id) REFERENCES games(id)
    )
  `);
});

// ===== USER ENDPOINTS =====

// Get or create user
app.post('/api/users', (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: 'Username required' });

  db.run('INSERT OR IGNORE INTO users (username) VALUES (?)', [username], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    
    db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(user);
    });
  });
});

// Get user by ID
app.get('/api/users/:id', (req, res) => {
  db.get('SELECT * FROM users WHERE id = ?', [req.params.id], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  });
});

// Get all users (leaderboard)
app.get('/api/users', (req, res) => {
  db.all('SELECT * FROM users ORDER BY peels DESC', (err, users) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(users);
  });
});

// ===== GAME ENDPOINTS =====

// Create game (admin only)
app.post('/api/games', (req, res) => {
  const { team1, team2, game_date, payout_multiplier, stats } = req.body;
  
  if (!team1 || !team2 || !game_date || !payout_multiplier) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  db.run(
    'INSERT INTO games (team1, team2, game_date, payout_multiplier, stats) VALUES (?, ?, ?, ?, ?)',
    [team1, team2, game_date, payout_multiplier, stats || ''],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, team1, team2, game_date, payout_multiplier, status: 'open' });
    }
  );
});

// Get all games
app.get('/api/games', (req, res) => {
  db.all('SELECT * FROM games ORDER BY game_date DESC', (err, games) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(games);
  });
});

// Get game by ID
app.get('/api/games/:id', (req, res) => {
  db.get('SELECT * FROM games WHERE id = ?', [req.params.id], (err, game) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!game) return res.status(404).json({ error: 'Game not found' });
    res.json(game);
  });
});

// Finish game (admin only)
app.post('/api/games/:id/finish', (req, res) => {
  const { winner } = req.body;
  const gameId = req.params.id;

  if (!winner) return res.status(400).json({ error: 'Winner required' });

  // Get game details
  db.get('SELECT * FROM games WHERE id = ?', [gameId], (err, game) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!game) return res.status(404).json({ error: 'Game not found' });

    // Get all wagers for this game
    db.all('SELECT * FROM wagers WHERE game_id = ? AND status = ?', [gameId, 'pending'], (err, wagers) => {
      if (err) return res.status(500).json({ error: err.message });

      // Process each wager
      let processedCount = 0;

      wagers.forEach((wager) => {
        const isWinner = wager.team_wagered === winner;
        const newStatus = isWinner ? 'won' : 'lost';
        const payout = isWinner ? Math.floor(wager.amount * game.payout_multiplier) : 0;

        // Update wager status and payout
        db.run(
          'UPDATE wagers SET status = ?, payout = ? WHERE id = ?',
          [newStatus, payout, wager.id],
          (err) => {
            if (err) console.error(err);
          }
        );

        // Update user peels
        if (isWinner) {
          db.run(
            'UPDATE users SET peels = peels + ? WHERE id = ?',
            [payout, wager.user_id],
            (err) => {
              if (err) console.error(err);
            }
          );
        } else {
          // Losers already lost their wager amount when placing it
        }

        processedCount++;
      });

      // Update game status
      db.run(
        'UPDATE games SET status = ?, winner = ? WHERE id = ?',
        ['closed', winner, gameId],
        (err) => {
          if (err) return res.status(500).json({ error: err.message });
          res.json({ message: 'Game finished', wagers_processed: wagers.length });
        }
      );
    });
  });
});

// ===== WAGER ENDPOINTS =====

// Place wager
app.post('/api/wagers', (req, res) => {
  const { user_id, game_id, team_wagered, amount } = req.body;

  if (!user_id || !game_id || !team_wagered || !amount) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Check user has enough peels
  db.get('SELECT * FROM users WHERE id = ?', [user_id], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.peels < amount) return res.status(400).json({ error: 'Insufficient peels' });

    // Deduct peels immediately
    db.run(
      'UPDATE users SET peels = peels - ? WHERE id = ?',
      [amount, user_id],
      (err) => {
        if (err) return res.status(500).json({ error: err.message });

        // Create wager
        db.run(
          'INSERT INTO wagers (user_id, game_id, team_wagered, amount) VALUES (?, ?, ?, ?)',
          [user_id, game_id, team_wagered, amount],
          function(err) {
            if (err) {
              // Refund peels if wager creation fails
              db.run('UPDATE users SET peels = peels + ? WHERE id = ?', [amount, user_id]);
              return res.status(500).json({ error: err.message });
            }
            res.json({ id: this.lastID, user_id, game_id, team_wagered, amount, status: 'pending' });
          }
        );
      }
    );
  });
});

// Get wagers for a game
app.get('/api/games/:id/wagers', (req, res) => {
  db.all('SELECT * FROM wagers WHERE game_id = ?', [req.params.id], (err, wagers) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(wagers);
  });
});

// Get wagers for a user
app.get('/api/users/:id/wagers', (req, res) => {
  db.all(
    `SELECT w.*, g.team1, g.team2, g.winner, g.status FROM wagers w 
     JOIN games g ON w.game_id = g.id 
     WHERE w.user_id = ? 
     ORDER BY w.created_at DESC`,
    [req.params.id],
    (err, wagers) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(wagers);
    }
  );
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});