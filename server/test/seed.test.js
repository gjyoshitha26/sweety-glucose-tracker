const test = require('node:test');
const assert = require('node:assert/strict');
const { generateReadings } = require('../db/seed');
const { todayString } = require('../src/validation/readings');

test('seed data respects every rule the API enforces', () => {
  const now = new Date(2026, 11, 12);
  const readings = generateReadings(now);
  const today = todayString(now);

  assert.ok(readings.length > 100);
  assert.ok(readings.every((r) => r.date <= today), 'no future dates');
  assert.ok(readings.every((r) => Number.isInteger(r.value) && r.value >= 40 && r.value <= 600), 'values in range');

  const keys = readings.map((r) => `${r.date}|${r.slot}`);
  assert.equal(new Set(keys).size, keys.length, 'one reading per slot per day');

  const perDay = {};
  for (const r of readings) perDay[r.date] = (perDay[r.date] || 0) + 1;
  assert.ok(Object.values(perDay).every((n) => n <= 4), 'at most 4 per day');
});

test('seed data spans the previous month and the current month', () => {
  const readings = generateReadings(new Date(2026, 11, 12)); // today is 12 Dec, previous month is November
  const inMonth = (prefix) => readings.filter((r) => r.date.startsWith(prefix));
  assert.ok(inMonth('2026-11').length > 50, 'plenty of November readings');
  assert.ok(inMonth('2026-12').length > 10, 'some December readings');
  assert.ok(readings.some((r) => r.date === '2026-11-01') && readings.some((r) => r.date === '2026-11-30'), 'November is covered start to end');
});
