const { SLOTS, MIN_VALUE, MAX_VALUE } = require('../constants/slots');

// Today's date as YYYY-MM-DD in the server's local time.
function todayString(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// True only for real calendar dates written as YYYY-MM-DD (rejects 2026-02-31).
function isValidDateString(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

// Checks one reading's own fields (not the database rules like duplicates).
// Returns { error } with a user-facing message, or { data } with clean values.
function validateReadingInput(body, now = new Date()) {
  const { date, slot, value } = body || {};

  if (value === undefined || value === null || String(value).trim() === '') {
    return { error: 'Please enter a glucose value.' };
  }
  const num = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isInteger(num) || num < MIN_VALUE || num > MAX_VALUE) {
    return { error: `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.` };
  }

  if (!isValidDateString(date)) {
    return { error: 'Please select a valid date.' };
  }
  if (date > todayString(now)) {
    return { error: 'Date cannot be in the future.' };
  }

  if (!SLOTS.includes(slot)) {
    return { error: 'Please choose a time slot.' };
  }

  return { data: { date, slot, value: num } };
}

module.exports = { validateReadingInput, isValidDateString, todayString };
