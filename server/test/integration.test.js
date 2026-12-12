// End-to-end tests against a real PostgreSQL (uses DATABASE_URL; run `npm run db:migrate` first).
// Skipped automatically when the database is unreachable.
// Each run creates its own users (unique emails) and deletes them afterwards.
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, request } = require('./helpers');
const db = require('../src/db');
const { todayString } = require('../src/validation/readings');
const { getReportRanges } = require('../src/services/reports');

const RUN = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const EMAIL = (who) => `test-${who}-${RUN}@example.com`;
const PASSWORD = 'password123';

let srv;
let reachable = false;
const tokens = {};
const api = (path, opts) => request(`${srv.url}${path}`, opts);

async function signUp(who) {
  const res = await api('/auth/register', { method: 'POST', body: { name: `Test ${who}`, email: EMAIL(who), password: PASSWORD } });
  assert.equal(res.status, 201);
  tokens[who] = res.body.token;
  return res;
}
const addReading = (who, body) => api('/readings', { method: 'POST', token: tokens[who], body });

test.before(async () => {
  try {
    await db.query('SELECT 1 FROM users LIMIT 1');
    reachable = true;
  } catch {
    return;
  }
  srv = await startServer();
});

test.after(async () => {
  if (reachable) {
    await db.query('DELETE FROM users WHERE email LIKE $1', [`test-%-${RUN}@example.com`]);
    await srv.close();
  }
  await db.pool.end();
});

const itDb = (name, fn) => test(name, async (t) => {
  if (!reachable) return t.skip('database not reachable (set DATABASE_URL and run npm run db:migrate)');
  await fn(t);
});

itDb('register stores a hashed password and never returns it', async () => {
  const res = await signUp('alice');
  assert.equal(res.body.user.email, EMAIL('alice'));
  assert.equal(res.body.user.password_hash, undefined);
  const { rows } = await db.query('SELECT password_hash FROM users WHERE email = $1', [EMAIL('alice')]);
  assert.notEqual(rows[0].password_hash, PASSWORD);
  assert.match(rows[0].password_hash, /^\$2[aby]\$/); // bcrypt format
});

itDb('duplicate email is rejected, even with different letter case', async () => {
  const res = await api('/auth/register', { method: 'POST', body: { name: 'X', email: EMAIL('alice').toUpperCase(), password: PASSWORD } });
  assert.equal(res.status, 409);
});

itDb('login works with the right password and fails with the wrong one', async () => {
  const good = await api('/auth/login', { method: 'POST', body: { email: EMAIL('alice'), password: PASSWORD } });
  assert.equal(good.status, 200);
  assert.ok(good.body.token);
  const bad = await api('/auth/login', { method: 'POST', body: { email: EMAIL('alice'), password: 'wrong-password' } });
  assert.equal(bad.status, 401);
  const unknown = await api('/auth/login', { method: 'POST', body: { email: EMAIL('nobody'), password: PASSWORD } });
  assert.equal(unknown.status, 401);
  assert.equal(unknown.body.error, bad.body.error); // same message either way
});

itDb('one reading per slot per day, with the expected message', async () => {
  const day = '2020-03-10';
  assert.equal((await addReading('alice', { date: day, slot: 'after_lunch', value: 130 })).status, 201);
  const dup = await addReading('alice', { date: day, slot: 'after_lunch', value: 140 });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.error, 'You already have an After lunch reading for this date.');
  // a different day is fine
  assert.equal((await addReading('alice', { date: '2020-03-11', slot: 'after_lunch', value: 140 })).status, 201);
});

itDb('a day holds at most 4 readings', async () => {
  const day = '2020-04-01';
  for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
    assert.equal((await addReading('alice', { date: day, slot, value: 100 })).status, 201);
  }
  const fifth = await addReading('alice', { date: day, slot: 'morning', value: 100 });
  assert.equal(fifth.status, 409);
  assert.equal(fifth.body.error, 'You can add only 4 readings per day.');
});

itDb('readings come back in slot order with labels, and the date does not shift', async () => {
  const res = await api('/readings?date=2020-04-01', { token: tokens.alice });
  assert.deepEqual(res.body.readings.map((r) => r.slot), ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']);
  assert.equal(res.body.readings[0].slotLabel, 'Morning (fasting)');
  assert.ok(res.body.readings.every((r) => r.date === '2020-04-01'));
});

itDb('edit and delete work, and an edit cannot collide with another reading', async () => {
  const day = '2020-05-05';
  const a = (await addReading('alice', { date: day, slot: 'morning', value: 100 })).body.reading;
  const b = (await addReading('alice', { date: day, slot: 'after_dinner', value: 150 })).body.reading;

  // changing only the value of its own slot is fine
  const same = await api(`/readings/${a.id}`, { method: 'PUT', token: tokens.alice, body: { date: day, slot: 'morning', value: 111 } });
  assert.equal(same.status, 200);
  assert.equal(same.body.reading.value, 111);

  // moving onto a slot that is taken is not
  const clash = await api(`/readings/${a.id}`, { method: 'PUT', token: tokens.alice, body: { date: day, slot: 'after_dinner', value: 111 } });
  assert.equal(clash.status, 409);

  assert.equal((await api(`/readings/${b.id}`, { method: 'DELETE', token: tokens.alice })).status, 204);
  assert.equal((await api(`/readings/${b.id}`, { method: 'DELETE', token: tokens.alice })).status, 404);
});

itDb('users cannot see, edit or delete each other\'s readings', async () => {
  await signUp('bob');
  const mine = (await addReading('alice', { date: '2020-06-06', slot: 'morning', value: 99 })).body.reading;

  assert.deepEqual((await api('/readings', { token: tokens.bob })).body.readings, []);
  assert.equal((await api(`/readings/${mine.id}`, { method: 'PUT', token: tokens.bob, body: { date: '2020-06-06', slot: 'morning', value: 100 } })).status, 404);
  assert.equal((await api(`/readings/${mine.id}`, { method: 'DELETE', token: tokens.bob })).status, 404);

  // still intact for alice
  const still = await api('/readings?date=2020-06-06', { token: tokens.alice });
  assert.equal(still.body.readings[0].value, 99);
});

itDb('reports compute the right numbers for each range and ignore other users', async () => {
  await signUp('carol');
  await signUp('dave');
  const today = todayString();
  const { monthToDate, previousMonth } = getReportRanges(today);

  // today: 100 and 200
  await addReading('carol', { date: today, slot: 'morning', value: 100 });
  await addReading('carol', { date: today, slot: 'after_lunch', value: 200 });
  // previous month: 50 and 61
  await addReading('carol', { date: previousMonth.from, slot: 'morning', value: 50 });
  await addReading('carol', { date: previousMonth.to, slot: 'after_dinner', value: 61 });
  // another user's reading must not leak in
  await addReading('dave', { date: today, slot: 'morning', value: 600 });

  // on the 1st of the month "today" and the month start are the same day
  const startIsToday = monthToDate.from === today;
  if (!startIsToday) await addReading('carol', { date: monthToDate.from, slot: 'after_breakfast', value: 150 });

  const res = await api(`/reports?date=${today}`, { token: tokens.carol });
  assert.equal(res.status, 200);

  assert.deepEqual(res.body.daily.stats, { count: 2, highest: 200, lowest: 100, average: 150 });
  assert.deepEqual(res.body.daily.readings.map((r) => [r.slot, r.value]), [['morning', 100], ['after_lunch', 200]]);

  const mtd = res.body.monthToDate.stats;
  if (startIsToday) assert.deepEqual(mtd, { count: 2, highest: 200, lowest: 100, average: 150 });
  else assert.deepEqual(mtd, { count: 3, highest: 200, lowest: 100, average: 150 });

  assert.deepEqual(res.body.previousMonth.stats, { count: 2, highest: 61, lowest: 50, average: 55.5 });
});

itDb('reports show an empty state for a user with no readings', async () => {
  await signUp('erin');
  const res = await api(`/reports?date=${todayString()}`, { token: tokens.erin });
  const empty = { count: 0, highest: null, lowest: null, average: null };
  assert.deepEqual(res.body.daily.stats, empty);
  assert.deepEqual(res.body.monthToDate.stats, empty);
  assert.deepEqual(res.body.previousMonth.stats, empty);
  assert.deepEqual(res.body.daily.readings, []);
});
