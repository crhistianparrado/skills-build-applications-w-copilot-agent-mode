import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type TeamItem = {
  _id?: string;
  name: string;
  mascot?: string;
  members?: unknown[];
};

export default function Teams() {
  const [teams, setTeams] = useState<TeamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<{ teams: TeamItem[] }>('/api/teams')
      .then((data) => {
        if (!active) return;
        setTeams(Array.isArray(data.teams) ? data.teams : []);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load teams. Please try again later.');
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
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>
        {loading && <p role="status">Loading teams...</p>}
        {!loading && error && <p role="alert" className="text-danger">{error}</p>}
        {!loading && !error && teams.length === 0 && <p>No teams yet.</p>}
        {!loading && !error && teams.length > 0 && (
          <ul className="list-group">
            {teams.map((team, idx) => (
              <li key={team._id ?? `${team.name}-${idx}`} className="list-group-item d-flex justify-content-between">
                <span>{team.name}</span>
                <span>{Array.isArray(team.members) ? team.members.length : 0} members</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
