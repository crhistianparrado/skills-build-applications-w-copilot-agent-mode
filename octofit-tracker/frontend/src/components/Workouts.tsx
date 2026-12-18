import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type WorkoutSuggestion = {
  _id?: string;
  title: string;
  reason?: string;
};

const DEFAULT_USER_EMAIL = 'mona@example.com';

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<WorkoutSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const encodedEmail = encodeURIComponent(DEFAULT_USER_EMAIL);
    getJson<{ suggestions: WorkoutSuggestion[] }>(`/api/workouts/suggestions/${encodedEmail}`)
      .then((data) => {
        if (!active) return;
        setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load workout suggestions. Please try again later.');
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
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        {loading && <p role="status">Loading workout suggestions...</p>}
        {!loading && error && <p role="alert" className="text-danger">{error}</p>}
        {!loading && !error && suggestions.length === 0 && <p>No workout suggestions available.</p>}
        {!loading && !error && suggestions.length > 0 && (
          <ul className="list-group">
            {suggestions.map((item, idx) => (
              <li key={item._id ?? `${item.title}-${idx}`} className="list-group-item">
                <strong>{item.title}</strong>
                {item.reason && <p className="mb-0">{item.reason}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
