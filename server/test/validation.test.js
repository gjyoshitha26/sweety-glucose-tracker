const test = require('node:test');
const assert = require('node:assert/strict');
const { validateReadingInput, isValidDateString } = require('../src/validation/readings');

const NOW = new Date(2026, 9, 15); // 15 Oct 2026
const ok = { date: '2026-10-15', slot: 'morning', value: 120 };

test('accepts a valid reading and normalises the value to a number', () => {
  assert.deepEqual(validateReadingInput({ ...ok, value: '120' }, NOW), { data: ok });
});

test('value is required', () => {
  for (const value of [undefined, null, '', '   ']) {
    assert.equal(validateReadingInput({ ...ok, value }, NOW).error, 'Please enter a glucose value.');
  }
});

test('value must be a whole number from 40 to 600', () => {
  const msg = 'Value must be between 40 and 600 mg/dl.';
  for (const value of [39, 601, 0, -5, 120.5, 'abc', NaN]) {
    assert.equal(validateReadingInput({ ...ok, value }, NOW).error, msg, `value ${value}`);
  }
  for (const value of [40, 600]) {
    assert.equal(validateReadingInput({ ...ok, value }, NOW).error, undefined, `value ${value}`);
  }
});

test('date cannot be in the future, but today is fine', () => {
  assert.equal(validateReadingInput({ ...ok, date: '2026-10-16' }, NOW).error, 'Date cannot be in the future.');
  assert.equal(validateReadingInput({ ...ok, date: '2026-10-15' }, NOW).error, undefined);
});

test('rejects missing, malformed and impossible dates', () => {
  for (const date of [undefined, '', '15/10/2026', '2026-2-3', '2026-02-31', '2026-13-01']) {
    assert.equal(validateReadingInput({ ...ok, date }, NOW).error, 'Please select a valid date.', `date ${date}`);
  }
  assert.equal(isValidDateString('2028-02-29'), true); // leap day
  assert.equal(isValidDateString('2026-02-29'), false);
});

test('slot must be one of the four known slots', () => {
  assert.equal(validateReadingInput({ ...ok, slot: 'brunch' }, NOW).error, 'Please choose a time slot.');
  for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
    assert.equal(validateReadingInput({ ...ok, slot }, NOW).error, undefined);
  }
});

test('handles a missing body without throwing', () => {
  assert.equal(validateReadingInput(undefined, NOW).error, 'Please enter a glucose value.');
});
