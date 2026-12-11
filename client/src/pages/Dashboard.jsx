import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { SLOTS } from '../constants.js';
import { formatDate, todayString } from '../dates.js';
import ReadingForm from '../components/ReadingForm.jsx';
import ReadingsList from '../components/ReadingsList.jsx';
import Reports from '../components/Reports.jsx';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [date, setDate] = useState(todayString());
  const [readings, setReadings] = useState([]);
  const [editing, setEditing] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [version, setVersion] = useState(0); // bumped whenever readings change, to refresh reports

  const load = useCallback(async () => {
    try {
      const data = await api(`/readings?date=${date}`);
      setReadings(data.readings);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  // Suggest the first slot not yet used on the selected day.
  const used = new Set(readings.map((r) => r.slot));
  const nextSlot = (SLOTS.find((s) => !used.has(s.value)) || SLOTS[0]).value;

  async function save(fields) {
    if (editing) {
      await api(`/readings/${editing.id}`, { method: 'PUT', body: fields });
    } else {
      await api('/readings', { method: 'POST', body: fields });
    }
    setEditing(null);
    setVersion((v) => v + 1);
    if (fields.date === date) await load();
    else setDate(fields.date); // jump to the day that was just saved
  }

  async function remove(reading) {
    if (!window.confirm(`Delete the ${reading.slotLabel} reading of ${reading.value} mg/dl?`)) return;
    try {
      await api(`/readings/${reading.id}`, { method: 'DELETE' });
      if (editing && editing.id === reading.id) setEditing(null);
      setVersion((v) => v + 1);
      await load();
    } catch (err) {
      setLoadError(err.message);
    }
  }

  return (
    <main className="page">
      <header className="topbar">
        <h1>Sweety</h1>
        <span>
          {user.name} <button type="button" className="secondary" onClick={logout}>Log out</button>
        </span>
      </header>

      <section className="panel">
        <ReadingForm
          defaultDate={date}
          defaultSlot={nextSlot}
          editing={editing}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      </section>

      <section className="panel">
        <div className="day-header">
          <h2>Readings for {formatDate(date)}</h2>
          <label>
            Day
            <input type="date" value={date} max={todayString()} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
        </div>
        {loadError && <p className="error" role="alert">{loadError}</p>}
        <ReadingsList readings={readings} onEdit={setEditing} onDelete={remove} />
      </section>

      <section className="panel">
        <h2>Reports</h2>
        <p className="hint">Based on the selected day above.</p>
        <Reports date={date} refreshKey={version} />
      </section>
    </main>
  );
}
