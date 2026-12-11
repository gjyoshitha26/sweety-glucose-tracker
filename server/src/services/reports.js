const pad = (n) => String(n).padStart(2, '0');
const fmt = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`; // m is 1-12

// Date ranges for the three reports, given the selected date (YYYY-MM-DD).
// e.g. 2026-10-15 -> daily 10-15, month-to-date 10-01..10-15, previous month 09-01..09-30.
function getReportRanges(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);

  const prevYear = m === 1 ? y - 1 : y;
  const prevMonth = m === 1 ? 12 : m - 1;
  const prevLastDay = new Date(Date.UTC(y, m - 1, 0)).getUTCDate(); // day 0 = last day of previous month

  return {
    daily: { from: dateStr, to: dateStr },
    monthToDate: { from: fmt(y, m, 1), to: dateStr },
    previousMonth: { from: fmt(prevYear, prevMonth, 1), to: fmt(prevYear, prevMonth, prevLastDay) },
  };
}

// Highest, lowest, average (1 decimal) and count. Empty list -> count 0 and nulls.
function buildStats(values) {
  const count = values.length;
  if (count === 0) return { count: 0, highest: null, lowest: null, average: null };

  const sum = values.reduce((a, b) => a + b, 0);
  return {
    count,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    // Integer maths before the single division avoids floating-point rounding surprises.
    average: Math.round((sum * 10) / count) / 10,
  };
}

module.exports = { getReportRanges, buildStats };
