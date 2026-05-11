const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db/database');
const gameRoutes = require('./routes/games');
const wagerRoutes = require('./routes/wagers');
const userRoutes = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Initialize database
db.initializeDatabase();

// Routes
app.use('/api/games', gameRoutes);
app.use('/api/wagers', wagerRoutes);
app.use('/api/users', userRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
