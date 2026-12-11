import { formatRange } from '../dates.js';

// One report: title, date range, and either the stats or a friendly empty state.
// `readings` (optional) is listed under the stats, used by the daily report.
export default function ReportCard({ title, range, stats, readings }) {
  return (
    <article className="report-card">
      <h3>{title}</h3>
      <p className="range">{formatRange(range.from, range.to)}</p>

      {stats.count === 0 ? (
        <p className="empty">No readings in this period yet.</p>
      ) : (
        <>
          <dl className="stats">
            <div><dt>Highest</dt><dd>{stats.highest}</dd></div>
            <div><dt>Lowest</dt><dd>{stats.lowest}</dd></div>
            <div><dt>Average</dt><dd>{stats.average.toFixed(1)}</dd></div>
            <div><dt>Readings</dt><dd>{stats.count}</dd></div>
          </dl>
          <p className="unit">Values in mg/dl</p>
          {readings && (
            <ul className="report-readings">
              {readings.map((r) => (
                <li key={r.id}><span>{r.slotLabel}</span><strong>{r.value}</strong></li>
              ))}
            </ul>
          )}
        </>
      )}
    </article>
  );
}
