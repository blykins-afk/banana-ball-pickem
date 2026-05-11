import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import axios from 'axios';

const API = 'http://localhost:5000/api';

export default function Dashboard() {
  const router = useRouter();
  const { user: userId } = router.query;
  const [user, setUser] = useState(null);
  const [wagers, setWagers] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      fetchData();
    }
  }, [userId]);

  const fetchData = async () => {
    try {
      const [userRes, wagersRes, leaderboardRes] = await Promise.all([
        axios.get(`${API}/users/${userId}`),
        axios.get(`${API}/users/${userId}/wagers`),
        axios.get(`${API}/users`)
      ]);
      setUser(userRes.data);
      setWagers(wagersRes.data);
      setLeaderboard(leaderboardRes.data);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center py-8 text-white">Loading...</div>;
  if (!user) return <div className="text-center py-8 text-white">User not found</div>;

  const wins = wagers.filter((w) => w.status === 'won').length;
  const losses = wagers.filter((w) => w.status === 'lost').length;
  const pending = wagers.filter((w) => w.status === 'pending').length;
  const totalWagered = wagers.reduce((sum, w) => sum + w.amount, 0);
  const totalWon = wagers.filter((w) => w.status === 'won').reduce((sum, w) => sum + (w.payout || 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500">
      <nav className="bg-black bg-opacity-30 backdrop-blur-md sticky top-0 z-50">
        <div className="container py-4 flex justify-between">
          <Link href="/">
            <button className="btn btn-primary">← Home</button>
          </Link>
          <h1 className="text-2xl font-bold text-white">📊 {user.username}'s Dashboard</h1>
          <div></div>
        </div>
      </nav>

      <div className="container py-8">
        {/* User Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="card bg-gradient-to-br from-yellow-300 to-orange-400 text-black">
            <p className="text-sm font-bold">Your Peels</p>
            <p className="text-4xl font-bold mt-2">🪶 {user.peels}</p>
          </div>
          <div className="card bg-gradient-to-br from-green-400 to-emerald-500 text-white">
            <p className="text-sm font-bold">Wins</p>
            <p className="text-4xl font-bold mt-2">✅ {wins}</p>
          </div>
          <div className="card bg-gradient-to-br from-red-400 to-pink-500 text-white">
            <p className="text-sm font-bold">Losses</p>
            <p className="text-4xl font-bold mt-2">❌ {losses}</p>
          </div>
          <div className="card bg-gradient-to-br from-blue-400 to-cyan-500 text-white">
            <p className="text-sm font-bold">Pending</p>
            <p className="text-4xl font-bold mt-2">⏳ {pending}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Wager History */}
          <div className="md:col-span-2">
            <div className="card">
              <h2 className="text-3xl font-bold mb-6">📋 Wager History</h2>
              {wagers.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No wagers yet. Go pick some games!</p>
              ) : (
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {wagers.map((wager) => (
                    <div key={wager.id} className="border-l-4 border-purple-500 pl-4 py-3 bg-gray-50 rounded">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-bold text-lg">{wager.team1} vs {wager.team2}</p>
                          <p className="text-gray-600">You wagered on: <span className="font-bold">{wager.team_wagered}</span></p>
                          <p className="text-gray-600">Amount: <span className="font-bold">{wager.amount} Peels</span></p>
                          {wager.status === 'won' && <p className="text-green-600 font-bold">✅ Won +{wager.payout} Peels</p>}
                          {wager.status === 'lost' && <p className="text-red-600 font-bold">❌ Lost</p>}
                          {wager.status === 'pending' && <p className="text-blue-600 font-bold">⏳ Pending</p>}
                        </div>
                        <span className={`px-3 py-1 rounded font-bold ${
                          wager.status === 'won' ? 'bg-green-200 text-green-800' :
                          wager.status === 'lost' ? 'bg-red-200 text-red-800' :
                          'bg-blue-200 text-blue-800'
                        }`}>
                          {wager.status.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Leaderboard */}
          <div>
            <div className="card">
              <h2 className="text-3xl font-bold mb-6">🏆 Leaderboard</h2>
              <div className="space-y-2">
                {leaderboard.map((player, idx) => (
                  <div
                    key={player.id}
                    className={`flex justify-between items-center p-3 rounded ${
                      player.id === parseInt(userId)
                        ? 'bg-yellow-200 font-bold border-2 border-yellow-400'
                        : 'bg-gray-100'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xl">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                      </span>
                      <span>{player.username}</span>
                    </div>
                    <span className="font-bold">🪶 {player.peels}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}