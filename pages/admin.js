import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import axios from 'axios';

const API = 'http://localhost:5000/api';

export default function Admin() {
  const router = useRouter();
  const { owner: ownerId } = router.query;
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [team1, setTeam1] = useState('');
  const [team2, setTeam2] = useState('');
  const [gameDate, setGameDate] = useState('');
  const [gameTime, setGameTime] = useState('');
  const [payoutMultiplier, setPayoutMultiplier] = useState('2');
  const [stats, setStats] = useState('');
  const [selectedWinner, setSelectedWinner] = useState('');
  const [finishingGameId, setFinishingGameId] = useState(null);

  useEffect(() => {
    // Only allow owner (ID 1) to access
    if (ownerId && ownerId !== '1') {
      router.push('/');
      return;
    }
    fetchGames();
  }, [ownerId]);

  const fetchGames = async () => {
    try {
      const res = await axios.get(`${API}/games`);
      setGames(res.data);
    } catch (err) {
      console.error('Error fetching games:', err);
    } finally {
      setLoading(false);
    }
  };

  const createGame = async (e) => {
    e.preventDefault();

    if (!team1 || !team2 || !gameDate || !gameTime || !payoutMultiplier) {
      alert('Please fill all required fields');
      return;
    }

    try {
      const fullDateTime = `${gameDate}T${gameTime}`;
      await axios.post(`${API}/games`, {
        team1,
        team2,
        game_date: fullDateTime,
        payout_multiplier: parseFloat(payoutMultiplier),
        stats: stats || null,
      });

      // Reset form
      setTeam1('');
      setTeam2('');
      setGameDate('');
      setGameTime('');
      setPayoutMultiplier('2');
      setStats('');

      fetchGames();
      alert('Game created successfully!');
    } catch (err) {
      alert(err.response?.data?.error || 'Error creating game');
    }
  };

  const finishGame = async (gameId) => {
    if (!selectedWinner) {
      alert('Please select a winner');
      return;
    }

    try {
      const res = await axios.post(`${API}/games/${gameId}/finish`, {
        winner: selectedWinner,
      });

      setSelectedWinner('');
      setFinishingGameId(null);
      fetchGames();
      alert(`Game finished! ${res.data.wagers_processed} wagers processed.`);
    } catch (err) {
      alert(err.response?.data?.error || 'Error finishing game');
    }
  };

  if (loading) return <div className="text-center py-8 text-white">Loading...</div>;

  const openGames = games.filter((g) => g.status === 'open');
  const closedGames = games.filter((g) => g.status === 'closed');

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-purple-500 to-pink-500">
      <nav className="bg-black bg-opacity-30 backdrop-blur-md">
        <div className="container py-4 flex justify-between">
          <Link href="/">
            <button className="btn btn-primary">← Home</button>
          </Link>
        </div>
      </nav>

      <div className="container py-8">
        <div className="card bg-orange-500 text-white mb-8">
          <h1 className="text-4xl font-bold">⚙️ Admin Panel</h1>
          <p className="text-lg mt-2">Create and manage Banana Ball games</p>
        </div>

        {/* Create Game Form */}
        <div className="card mb-8 bg-gradient-to-br from-green-50 to-blue-50">
          <h2 className="text-3xl font-bold mb-6">➕ Create New Game</h2>
          <form onSubmit={createGame} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold mb-2">Team 1 *</label>
                <input
                  type="text"
                  value={team1}
                  onChange={(e) => setTeam1(e.target.value)}
                  placeholder="e.g., Savannah Bananas"
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-2">Team 2 *</label>
                <input
                  type="text"
                  value={team2}
                  onChange={(e) => setTeam2(e.target.value)}
                  placeholder="e.g., Nashville Sounds"
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-2">Game Date *</label>
                <input
                  type="date"
                  value={gameDate}
                  onChange={(e) => setGameDate(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-2">Game Time *</label>
                <input
                  type="time"
                  value={gameTime}
                  onChange={(e) => setGameTime(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-2">Payout Multiplier * (e.g., 2.5)</label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  value={payoutMultiplier}
                  onChange={(e) => setPayoutMultiplier(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-2">Stats (Optional)</label>
                <input
                  type="text"
                  value={stats}
                  onChange={(e) => setStats(e.target.value)}
                  placeholder="e.g., Weather, Venue info"
                  className="w-full border border-gray-300 rounded px-3 py-2"
                />
              </div>
            </div>

            <button type="submit" className="btn btn-success w-full text-lg py-3">
              Create Game
            </button>
          </form>
        </div>

        {/* Open Games */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white mb-6">📊 Open Games ({openGames.length})</h2>
          {openGames.length === 0 ? (
            <div className="card text-center">
              <p className="text-gray-500">No open games</p>
            </div>
          ) : (
            <div className="space-y-4">
              {openGames.map((game) => (
                <div key={game.id} className="card">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                    <div>
                      <h3 className="text-2xl font-bold">{game.team1} vs {game.team2}</h3>
                      <p className="text-gray-600">📅 {new Date(game.game_date).toLocaleString()}</p>
                      <p className="text-gray-600">💰 {game.payout_multiplier}x payout</p>
                      {game.stats && <p className="text-gray-600">📊 {game.stats}</p>}
                    </div>

                    {finishingGameId === game.id ? (
                      <div className="space-y-2">
                        <select
                          value={selectedWinner}
                          onChange={(e) => setSelectedWinner(e.target.value)}
                          className="w-full border border-gray-300 rounded px-3 py-2"
                        >
                          <option value="">Select Winner...</option>
                          <option value={game.team1}>{game.team1}</option>
                          <option value={game.team2}>{game.team2}</option>
                        </select>
                        <div className="flex gap-2">
                          <button
                            onClick={() => finishGame(game.id)}
                            className="btn btn-success flex-1"
                          >
                            Confirm Winner
                          </button>
                          <button
                            onClick={() => {
                              setFinishingGameId(null);
                              setSelectedWinner('');
                            }}
                            className="btn btn-warning flex-1"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setFinishingGameId(game.id)}
                        className="btn btn-warning"
                      >
                        Finish Game
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Closed Games */}
        <div>
          <h2 className="text-3xl font-bold text-white mb-6">🏁 Closed Games ({closedGames.length})</h2>
          {closedGames.length === 0 ? (
            <div className="card text-center">
              <p className="text-gray-500">No closed games yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {closedGames.map((game) => (
                <div key={game.id} className="card opacity-75">
                  <h3 className="text-2xl font-bold mb-2">{game.team1} vs {game.team2}</h3>
                  <p className="text-gray-600 mb-2">📅 {new Date(game.game_date).toLocaleString()}</p>
                  <p className="text-lg font-bold">🏆 Winner: <span className="text-green-600">{game.winner}</span></p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
