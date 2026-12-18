import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardEntry = {
  teamId?: string;
  teamName: string;
  totalPoints: number;
  rank: number;
};

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((data) => {
        if (!active) return;
        setEntries(Array.isArray(data.leaderboard) ? data.leaderboard : []);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load leaderboard. Please try again later.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Leaderboard</h2>
        <p>Compare team point totals.</p>
        {loading && <p role="status">Loading leaderboard...</p>}
        {!loading && error && <p role="alert" className="text-danger">{error}</p>}
        {!loading && !error && entries.length === 0 && <p>No leaderboard rankings yet.</p>}
        {!loading && !error && entries.length > 0 && (
          <ul className="list-group">
            {entries.map((entry, idx) => (
              <li key={entry.teamId ?? `${entry.teamName}-${idx}`} className="list-group-item d-flex justify-content-between">
                <span>#{entry.rank} {entry.teamName}</span>
                <span>{entry.totalPoints} pts</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
