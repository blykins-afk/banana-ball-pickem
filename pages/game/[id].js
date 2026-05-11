import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import axios from 'axios';

const API = 'http://localhost:5000/api';

export default function GameDetail() {
  const router = useRouter();
  const { id, user: userId } = router.query;
  const [game, setGame] = useState(null);
  const [user, setUser] = useState(null);
  const [wagerAmount, setWagerAmount] = useState('');
  const [selectedTeam, setSelectedTeam] = useState('');
  const [loading, setLoading] = useState(true);
  const [wagers, setWagers] = useState([]);

  useEffect(() => {
    if (id && userId) {
      fetchGameAndUser();
    }
  }, [id, userId]);

  const fetchGameAndUser = async () => {
    try {
      const [gameRes, userRes, wagersRes] = await Promise.all([
        axios.get(`${API}/games/${id}`),
        axios.get(`${API}/users/${userId}`),
        axios.get(`${API}/games/${id}/wagers`)
      ]);
      setGame(gameRes.data);
      setUser(userRes.data);
      setWagers(wagersRes.data);
      setSelectedTeam(gameRes.data.team1);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const placeWager = async (e) => {
    e.preventDefault();

    if (!wagerAmount || wagerAmount <= 0) {
      alert('Enter a valid wager amount');
      return;
    }

    if (wagerAmount > user.peels) {
      alert('Insufficient peels!');
      return;
    }

    try {
      await axios.post(`${API}/wagers`, {
        user_id: user.id,
        game_id: game.id,
        team_wagered: selectedTeam,
        amount: parseInt(wagerAmount)
      });

      setWagerAmount('');
      fetchGameAndUser();
      alert('Wager placed!');
    } catch (err) {
      alert(err.response?.data?.error || 'Error placing wager');
    }
  };

  if (loading) return <div className="text-center py-8 text-white">Loading...</div>;
  if (!game) return <div className="text-center py-8 text-white">Game not found</div>;

  const userWager = wagers.find((w) => w.user_id === parseInt(userId));
  const potentialPayout = wagerAmount ? Math.floor(wagerAmount * game.payout_multiplier) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500">
      <nav className="bg-black bg-opacity-30 backdrop-blur-md">
        <div className="container py-4">
          <Link href={`/?user=${userId}`}>
            <button className="btn btn-primary">← Back to Games</button>
          </Link>
        </div>
      </nav>

      <div className="container py-8">
        {/* Game Header */}
        <div className="card bg-gradient-to-r from-blue-400 to-purple-400 text-white mb-8">
          <h1 className="text-5xl font-bold">{game.team1} vs {game.team2}</h1>
          <p className="text-xl mt-2">📅 {new Date(game.game_date).toLocaleString()}</p>
          <p className="text-lg mt-2">Status: <span className="font-bold uppercase">{game.status}</span></p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Game Details */}
          <div className="md:col-span-1">
            <div className="card">
              <h2 className="text-2xl font-bold mb-4">Game Details</h2>
              <div className="space-y-3">
                <div>
                  <p className="text-gray-600">Payout Multiplier</p>
                  <p className="text-2xl font-bold text-green-600">{game.payout_multiplier}x</p>
                </div>
                {game.stats && (
                  <div>
                    <p className="text-gray-600">Stats</p>
                    <p className="text-lg">{game.stats}</p>
                  </div>
                )}
                {game.winner && (
                  <div>
                    <p className="text-gray-600">Winner</p>
                    <p className="text-xl font-bold text-green-600">🏆 {game.winner}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Wager Form */}
          <div className="md:col-span-2">
            {game.status === 'open' ? (
              <div className="card">
                <h2 className="text-2xl font-bold mb-6">💰 Place Your Wager</h2>

                {user ? (
                  <>
                    <div className="bg-yellow-100 border-2 border-yellow-400 rounded p-4 mb-6">
                      <p className="text-lg font-bold">Your Peels: <span className="text-yellow-600">{user.peels}</span></p>
                    </div>

                    {userWager ? (
                      <div className="bg-blue-100 border-2 border-blue-400 rounded p-4 mb-6">
                        <p className="font-bold">✅ You've wagered on this game!</p>
                        <p>Team: {userWager.team_wagered}</p>
                        <p>Amount: {userWager.amount} Peels</p>
                      </div>
                    ) : (
                      <form onSubmit={placeWager} className="space-y-4">
                        <div>
                          <label className="block text-sm font-bold mb-2">Select Team</label>
                          <select
                            value={selectedTeam}
                            onChange={(e) => setSelectedTeam(e.target.value)}
                            className="w-full border border-gray-300 rounded px-3 py-2"
                          >
                            <option value={game.team1}>{game.team1}</option>
                            <option value={game.team2}>{game.team2}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-bold mb-2">Wager Amount (Peels)</label>
                          <input
                            type="number"
                            min="1"
                            max={user.peels}
                            value={wagerAmount}
                            onChange={(e) => setWagerAmount(e.target.value)}
                            placeholder="Enter amount"
                            className="w-full border border-gray-300 rounded px-3 py-2"
                          />
                        </div>

                        {wagerAmount && (
                          <div className="bg-green-100 border-2 border-green-400 rounded p-4">
                            <p className="text-gray-700">If you win:</p>
                            <p className="text-2xl font-bold text-green-600">{potentialPayout} Peels</p>
                            <p className="text-sm text-gray-600">({wagerAmount} × {game.payout_multiplier})</p>
                          </div>
                        )}

                        <button type="submit" className="btn btn-success w-full text-lg py-3">
                          Place Wager
                        </button>
                      </form>
                    )}
                  </>
                ) : (
                  <p className="text-gray-600">Please login to place a wager</p>
                )}
              </div>
            ) : (
              <div className="card">
                <h2 className="text-2xl font-bold mb-4">🏁 Game Finished</h2>
                <p className="text-xl">Winner: <span className="font-bold text-green-600">{game.winner}</span></p>
                {userWager && (
                  <div className="mt-4">
                    <p>Your wager: {userWager.team_wagered} ({userWager.amount} Peels)</p>
                    <p className={`text-lg font-bold ${userWager.status === 'won' ? 'text-green-600' : 'text-red-600'}`}>
                      Result: {userWager.status === 'won' ? '✅ WON' : '❌ LOST'}
                    </p>
                    {userWager.payout && <p className="text-green-600 font-bold">Payout: +{userWager.payout} Peels</p>}
                  </div>
                )}
              </div>
            )}

            {/* All Wagers */}
            <div className="card mt-8">
              <h2 className="text-2xl font-bold mb-4">📊 All Wagers</h2>
              {wagers.length === 0 ? (
                <p className="text-gray-600">No wagers yet</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {wagers.map((w) => (
                    <div key={w.id} className="border-l-4 border-blue-500 pl-4 py-2">
                      <p className="font-bold">User #{w.user_id} wagered {w.amount} Peels on {w.team_wagered}</p>
                      {w.status !== 'pending' && (
                        <p className={`text-sm ${w.status === 'won' ? 'text-green-600' : 'text-red-600'}`}>
                          {w.status === 'won' ? '✅ Won' : '❌ Lost'} {w.payout && `(+${w.payout})`}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}