# 🍌 Banana Ball Pick'em

A fun web application for wagering on Banana Ball games with friends!

## Features

✅ Players start with 100 Peels (in-game currency)
✅ Browse available games and place wagers
✅ Automatic payout calculations based on game results
✅ Admin panel to create games and mark winners
✅ Leaderboard to track player rankings
✅ Detailed wager history and statistics

## Tech Stack

- **Frontend**: Next.js 14 + React + Tailwind CSS
- **Backend**: Express.js + Node.js
- **Database**: SQLite3
- **HTTP Client**: Axios

## Installation

```bash
npm install
```

## Running the Application

Development mode (runs both frontend and backend):

```bash
npm run dev
```

This will start:
- Frontend on http://localhost:3000
- Backend on http://localhost:5000

## Building for Production

```bash
npm run build
npm start
```

## Database

SQLite database is automatically created at `./pickem.db` on first run.

Tables:
- `users` - Player accounts with Peels balance
- `games` - Game details and results
- `wagers` - Individual player wagers

## API Endpoints

### User Management
- `POST /api/users` - Create/get user
- `GET /api/users` - Get all users (leaderboard)
- `GET /api/users/:id` - Get user details

### Games
- `POST /api/games` - Create game (admin)
- `GET /api/games` - List all games
- `GET /api/games/:id` - Get game details
- `POST /api/games/:id/finish` - Finish game and process wagers

### Wagers
- `POST /api/wagers` - Place a wager
- `GET /api/games/:id/wagers` - Get wagers for a game
- `GET /api/users/:id/wagers` - Get user's wager history

## How to Use

1. Visit http://localhost:3000
2. Login/Register with a username
3. You start with 100 Peels
4. Browse available games and place wagers
5. View your dashboard to track wins/losses
6. Admin can create games and finish them at http://localhost:3000/admin?owner=1

## Admin Access

The admin panel is available at http://localhost:3000/admin?owner=1

Only the owner (User ID 1) can:
- Create new games
- Add game details (date, time, teams, stats, payout multiplier)
- Finish games and select winners
- Process automatic payouts for all wagers

## Game Flow

1. Admin creates a game with team names, date/time, and payout multiplier
2. Players view the game and place wagers on their chosen team
3. Peels are deducted from player balance immediately
4. Admin finishes the game by selecting the winning team
5. System automatically:
   - Marks all wagers as won/lost
   - Calculates payouts: `wager_amount × payout_multiplier`
   - Credits winners with their payout
   - Updates all player balances

## License

MIT
