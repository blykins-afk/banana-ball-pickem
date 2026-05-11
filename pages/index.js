import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import axios from 'axios';

const API = 'http://localhost:5000/api';

export default function Home() {
  const router = useRouter();
  const [games, setGames] = useState([]);
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in (in URL)
    const userId = localStorage.getItem('userId');
    if (userId) {
      fetchUser(userId);
    }
    fetchGames();
  }, []);

  const fetchUser = async (userId) => {
    try {
      const res = await axios.get(`${API}/users/${userId}`);
      setUser(res.data);
    } catch (err) {
      console.error('Error fetching user:', err);
      localStorage.removeItem('userId');
    }
  };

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

  const loginOrRegister = async (e) => {
    e.preventDefault();
    if (!username) return;

    try {
      const res = await axios.post(`${API}/users`, { username });
      setUser(res.data);
      localStorage.setItem('userId', res.data.id);
      setUsername('');
    } catch (err) {
      alert(err.response?.data?.error || 'Error creating user');
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('userId');
  };

  if (loading) return <div className="text-center py-8 text-white">Loading...</div>;

  const openGames = games.filter((g) => g.status === 'open');
  const closedGames = games.filter((g) => g.status === 'closed');

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-400 via-purple-500 to-pink-500">
      {/* Navigation */}
      <nav className="bg-black bg-opacity-40 backdrop-blur-md sticky top-0 z-50">
        <div className="container py-4 flex justify-between items-center">
          <div className="text-3xl font-bold text-yellow-300">🍌 Banana Ball Pick'em</div>
          <div className="flex gap-4 items-center">
            {user ? (
              <>
                <span className="text-white font-bold text-lg">{user.username}</span>
                <span className="text-yellow-300 font-bold text-xl">🪶 {user.peels} Peels</span>
                <Link href={`/dashboard?user=${user.id}`}>
                  <button className="btn btn-primary">Dashboard</button>
                </Link>
                <button onClick={logout} className="btn btn-danger">Logout</button>
              </>
            ) : (
              <form onSubmit={loginOrRegister} className="flex gap-2">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="px-3 py-2 rounded"
                />
                <button type="submit" className="btn btn-success">Login</button>
              </form>
            )}
            {user?.id === 1 && (
              <Link href={`/admin?owner=1`}>
                <button className="btn btn-warning">Admin</button>
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div className="container py-8">
        <div className="card bg-gradient-to-r from-yellow-300 to-orange-400 text-black mb-8 text-center">
          <h1 className="text-5xl font-bold">🎮 Pick Your Winners</h1>
          <p className="text-xl mt-2">Wager your Peels on Banana Ball games and watch the payouts roll in!</p>
        </div>

        {/* Open Games */}
        <div className="mb-12">
          <h2 className="text-4xl font-bold text-white mb-6">🔥 Open Games ({openGames.length})</h2>
          {openGames.length === 0 ? (
            <div className="card text-center">
              <p className="text-gray-600 text-lg">No open games yet. Check back soon!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {openGames.map((game) => (
                <Link key={game.id} href={`/game/${game.id}?user=${user?.id || 0}`}>
                  <div className="card hover:shadow-2xl transition cursor-pointer bg-white">
                    <h3 className="text-2xl font-bold mb-2">{game.team1} vs {game.team2}</h3>
                    <p className="text-gray-600 mb-2">📅 {new Date(game.game_date).toLocaleString()}</p>
                    <p className="text-lg font-bold text-green-600">💰 {game.payout_multiplier}x Payout</p>
                    {game.stats && <p className="text-gray-600 mt-2">📊 {game.stats}</p>}
                    <div className="mt-4 text-blue-600 font-bold">View Game →</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Closed Games */}
        <div>
          <h2 className="text-4xl font-bold text-white mb-6">🏁 Completed Games ({closedGames.length})</h2>
          {closedGames.length === 0 ? (
            <div className="card text-center">
              <p className="text-gray-600 text-lg">No completed games yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {closedGames.map((game) => (
                <div key={game.id} className="card bg-white opacity-80">
                  <h3 className="text-2xl font-bold mb-2">{game.team1} vs {game.team2}</h3>
                  <p className="text-gray-600 mb-4">📅 {new Date(game.game_date).toLocaleString()}</p>
                  <p className="text-xl font-bold">🏆 Winner: <span className="text-green-600">{game.winner}</span></p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}