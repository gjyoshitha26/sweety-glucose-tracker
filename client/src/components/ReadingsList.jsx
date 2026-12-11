export default function ReadingsList({ readings, onEdit, onDelete }) {
  if (readings.length === 0) {
    return <p className="empty">No readings for this date yet. Add your first one above.</p>;
  }
  return (
    <ul className="readings">
      {readings.map((r) => (
        <li key={r.id}>
          <span className="slot">{r.slotLabel}</span>
          <span className="value">{r.value} <small>mg/dl</small></span>
          <span className="actions">
            <button type="button" className="secondary" onClick={() => onEdit(r)}>Edit</button>
            <button type="button" className="danger" onClick={() => onDelete(r)}>Delete</button>
          </span>
        </li>
      ))}
    </ul>
  );
}
