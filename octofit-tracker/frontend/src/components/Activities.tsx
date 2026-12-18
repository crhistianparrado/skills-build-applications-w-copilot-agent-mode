import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type ActivityItem = {
  _id?: string;
  type: string;
  minutes: number;
  points: number;
};

export default function Activities() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getJson<{ activities: ActivityItem[] }>('/api/activities')
      .then((data) => {
        if (!active) return;
        setActivities(Array.isArray(data.activities) ? data.activities : []);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load activities. Please try again later.');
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
        <h2 className="h4">Activities</h2>
        <p>Track student activity minutes and points.</p>
        {loading && <p role="status">Loading activities...</p>}
        {!loading && error && <p role="alert" className="text-danger">{error}</p>}
        {!loading && !error && activities.length === 0 && <p>No activities yet.</p>}
        {!loading && !error && activities.length > 0 && (
          <ul className="list-group">
            {activities.map((item, idx) => (
              <li key={item._id ?? `${item.type}-${idx}`} className="list-group-item d-flex justify-content-between">
                <span>{item.type}</span>
                <span>{item.minutes} min · {item.points} pts</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
