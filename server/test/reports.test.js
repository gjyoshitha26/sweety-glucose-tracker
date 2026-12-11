const test = require('node:test');
const assert = require('node:assert/strict');
const { getReportRanges, buildStats } = require('../src/services/reports');

test('ranges match the assignment example (selected date 15 Oct 2026)', () => {
  assert.deepEqual(getReportRanges('2026-10-15'), {
    daily: { from: '2026-10-15', to: '2026-10-15' },
    monthToDate: { from: '2026-10-01', to: '2026-10-15' },
    previousMonth: { from: '2026-09-01', to: '2026-09-30' },
  });
});

test('previous month rolls back across a year boundary', () => {
  assert.deepEqual(getReportRanges('2026-01-10').previousMonth, { from: '2025-12-01', to: '2025-12-31' });
});

test('previous month handles short months and leap years', () => {
  assert.equal(getReportRanges('2026-03-31').previousMonth.to, '2026-02-28');
  assert.equal(getReportRanges('2028-03-05').previousMonth.to, '2028-02-29');
});

test('month-to-date on the 1st is just that day', () => {
  assert.deepEqual(getReportRanges('2026-12-01').monthToDate, { from: '2026-12-01', to: '2026-12-01' });
});

test('stats for no readings are empty, not zero', () => {
  assert.deepEqual(buildStats([]), { count: 0, highest: null, lowest: null, average: null });
});

test('stats report highest, lowest, average and count', () => {
  assert.deepEqual(buildStats([90, 120, 150, 101]), { count: 4, highest: 150, lowest: 90, average: 115.3 });
  assert.deepEqual(buildStats([100]), { count: 1, highest: 100, lowest: 100, average: 100 });
});

test('average is rounded to 1 decimal (half rounds up)', () => {
  assert.equal(buildStats([100, 100, 101]).average, 100.3); // 100.333...
  assert.equal(buildStats([100, 101]).average, 100.5);
  assert.equal(buildStats([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2]).average, 1.1); // 1.05 -> 1.1
});
