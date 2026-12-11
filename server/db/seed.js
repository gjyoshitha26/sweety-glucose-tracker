// Creates (or resets) a demo user with about two months of sample readings.
//   npm run db:seed
// Demo login: demo@example.com / demo1234
require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
const bcrypt = require('bcryptjs');
const { SLOTS, MIN_VALUE, MAX_VALUE } = require('../src/constants/slots');
const { todayString } = require('../src/validation/readings');

const DEMO = { name: 'Demo Patient', email: 'demo@example.com', password: 'demo1234' };
const DAYS_BACK = 62; // covers the previous month and the current month so far

// Typical readings per slot (mg/dl) and how much they wobble.
const BASE = { morning: 105, after_breakfast: 150, after_lunch: 145, after_dinner: 140 };
const SPREAD = 30;
const SKIP_CHANCE = 0.2; // so some days have fewer than 4 readings

// Small seeded random generator, so the same data is produced every run.
function makeRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// Returns [{ date, slot, value }] for the last DAYS_BACK days up to and including today.
// Never produces a future date, a duplicate slot on a day, or a value outside 40-600.
function generateReadings(now = new Date(), random = makeRandom(42)) {
  const out = [];
  for (let back = DAYS_BACK; back >= 0; back--) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
    const date = todayString(day);
    for (const slot of SLOTS) {
      if (random() < SKIP_CHANCE) continue;
      const raw = BASE[slot] + Math.round((random() - 0.5) * 2 * SPREAD);
      out.push({ date, slot, value: Math.min(MAX_VALUE, Math.max(MIN_VALUE, raw)) });
    }
  }
  return out;
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo data when NODE_ENV=production.');
  }
  const db = require('../src/db');
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    // Re-running resets the demo user (their readings are removed by ON DELETE CASCADE).
    await client.query('DELETE FROM users WHERE lower(email) = $1', [DEMO.email]);
    const passwordHash = await bcrypt.hash(DEMO.password, 10);
    const { rows } = await client.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      [DEMO.name, DEMO.email, passwordHash]
    );
    const userId = rows[0].id;

    const readings = generateReadings();
    for (const r of readings) {
      await client.query(
        'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
        [userId, r.date, r.slot, r.value]
      );
    }
    await client.query('COMMIT');
    console.log(`Seeded ${DEMO.email} with ${readings.length} readings. Password: ${DEMO.password}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await db.pool.end();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Seed failed:', err.message || err.code || err);
    process.exitCode = 1;
  });
}

module.exports = { generateReadings };
