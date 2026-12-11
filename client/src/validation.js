import { MIN_VALUE, MAX_VALUE } from './constants.js';
import { todayString } from './dates.js';

// Quick checks for instant feedback. The server repeats these and also enforces
// the rules that need the database (one per slot per day, max 4 per day).
// Returns an error message, or '' if the fields look fine.
export function validateReadingForm({ date, value }, now = new Date()) {
  if (String(value).trim() === '') return 'Please enter a glucose value.';
  const num = Number(value);
  if (!Number.isInteger(num) || num < MIN_VALUE || num > MAX_VALUE) {
    return `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
  }
  if (!date) return 'Please select a valid date.';
  if (date > todayString(now)) return 'Date cannot be in the future.';
  return '';
}
