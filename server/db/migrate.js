// Applies db/schema.sql to the database in DATABASE_URL.
require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
const fs = require('fs');
const path = require('path');
const db = require('../src/db');

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await db.query(sql);
  console.log('Database schema applied.');
}

main()
  .catch((err) => {
    console.error('Migration failed:', err.message || err.code || err);
    process.exitCode = 1;
  })
  .finally(() => db.pool.end());
