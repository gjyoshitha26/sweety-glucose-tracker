import { useEffect, useState } from 'react';
import { api } from '../api.js';
import ReportCard from './ReportCard.jsx';

// Shows the three reports for `date`. Pass a new `refreshKey` to reload after readings change.
export default function Reports({ date, refreshKey }) {
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false; // ignore a slow response for a date we've already moved away from
    api(`/reports?date=${date}`)
      .then((data) => {
        if (cancelled) return;
        setReports(data);
        setError('');
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [date, refreshKey]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!reports) return <p className="empty">Loading reports…</p>;

  return (
    <div className="reports">
      <ReportCard title="Daily" range={reports.daily.range} stats={reports.daily.stats} readings={reports.daily.readings} />
      <ReportCard title="Month to date" range={reports.monthToDate.range} stats={reports.monthToDate.stats} />
      <ReportCard title="Monthly (previous month)" range={reports.previousMonth.range} stats={reports.previousMonth.stats} />
    </div>
  );
}
