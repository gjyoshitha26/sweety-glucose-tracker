const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Today's date as YYYY-MM-DD in the browser's local time.
export function todayString(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const parts = (dateStr) => dateStr.split('-').map(Number);

// "2026-10-15" -> "15 Oct 2026"
export function formatDate(dateStr) {
  const [y, m, d] = parts(dateStr);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// ("2026-10-01", "2026-10-15") -> "1 Oct – 15 Oct 2026"; same day -> "15 Oct 2026".
export function formatRange(from, to) {
  if (from === to) return formatDate(to);
  const [fy, fm, fd] = parts(from);
  const [ty] = parts(to);
  if (fy !== ty) return `${formatDate(from)} – ${formatDate(to)}`;
  return `${fd} ${MONTHS[fm - 1]} – ${formatDate(to)}`;
}
