import { useEffect, useState } from 'react';
import { SLOTS } from '../constants.js';
import { todayString } from '../dates.js';
import { validateReadingForm } from '../validation.js';

// Adds a reading, or edits one when `editing` is set.
// onSave(fields) must reject with an Error whose message is shown to the user.
export default function ReadingForm({ defaultDate, defaultSlot, editing, onSave, onCancel }) {
  const [date, setDate] = useState(defaultDate);
  const [slot, setSlot] = useState(defaultSlot);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Fill the form when starting an edit; follow the selected day/slot otherwise.
  useEffect(() => {
    if (editing) {
      setDate(editing.date);
      setSlot(editing.slot);
      setValue(String(editing.value));
    } else {
      setDate(defaultDate);
      setSlot(defaultSlot);
      setValue('');
    }
    setError('');
  }, [editing, defaultDate, defaultSlot]);

  async function onSubmit(e) {
    e.preventDefault();
    const problem = validateReadingForm({ date, value });
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onSave({ date, slot, value: Number(value) });
      setValue('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="reading-form">
      <h2>{editing ? 'Edit reading' : 'Add a reading'}</h2>
      <div className="row">
        <label>
          Date
          <input type="date" value={date} max={todayString()} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          Time slot
          <select value={slot} onChange={(e) => setSlot(e.target.value)}>
            {SLOTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </label>
        <label>
          Glucose (mg/dl)
          <input type="number" inputMode="numeric" step="1" value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button type="submit" disabled={busy}>
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Add reading'}
        </button>
        {editing && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
