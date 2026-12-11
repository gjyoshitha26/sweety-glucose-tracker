const db = require('../db');
const { SLOT_LABELS, MAX_READINGS_PER_DAY } = require('../constants/slots');
const { validateReadingInput, isValidDateString } = require('../validation/readings');

// reading_date is formatted in SQL so it never shifts with timezones.
const COLUMNS = `id, to_char(reading_date, 'YYYY-MM-DD') AS date, slot, value`;

const SLOT_ORDER = `CASE slot
  WHEN 'morning' THEN 1 WHEN 'after_breakfast' THEN 2
  WHEN 'after_lunch' THEN 3 ELSE 4 END`;

function present(row) {
  return { id: row.id, date: row.date, slot: row.slot, slotLabel: SLOT_LABELS[row.slot], value: row.value };
}

function parseId(req) {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

const DUPLICATE_MSG = (slot) => {
  const label = SLOT_LABELS[slot];
  return `You already have ${/^[AEIOU]/i.test(label) ? 'an' : 'a'} ${label} reading for this date.`;
};

// Checks the rules that need the database. excludeId lets an edit ignore itself.
// Returns an error message or null.
async function checkDayRules(userId, { date, slot }, excludeId = 0) {
  const { rows } = await db.query(
    `SELECT slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND id <> $3`,
    [userId, date, excludeId]
  );
  if (rows.length >= MAX_READINGS_PER_DAY) return 'You can add only 4 readings per day.';
  if (rows.some((r) => r.slot === slot)) {
    return DUPLICATE_MSG(slot);
  }
  return null;
}

async function list(req, res, next) {
  try {
    const { date } = req.query;
    if (date !== undefined && !isValidDateString(date)) {
      return res.status(400).json({ error: 'Please select a valid date.' });
    }
    const params = [req.user.id];
    let where = 'user_id = $1';
    if (date) {
      params.push(date);
      where += ' AND reading_date = $2';
    }
    const { rows } = await db.query(
      `SELECT ${COLUMNS} FROM readings WHERE ${where} ORDER BY reading_date DESC, ${SLOT_ORDER}`,
      params
    );
    res.json({ readings: rows.map(present) });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { error, data } = validateReadingInput(req.body);
    if (error) return res.status(400).json({ error });

    const dayError = await checkDayRules(req.user.id, data);
    if (dayError) return res.status(409).json({ error: dayError });

    try {
      const { rows } = await db.query(
        `INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)
         RETURNING ${COLUMNS}`,
        [req.user.id, data.date, data.slot, data.value]
      );
      res.status(201).json({ reading: present(rows[0]) });
    } catch (err) {
      // Two requests racing past the check above: the unique constraint still protects us.
      if (err.code === '23505') return res.status(409).json({ error: DUPLICATE_MSG(data.slot) });
      throw err;
    }
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = parseId(req);
    if (!id) return res.status(404).json({ error: 'Reading not found.' });

    const { error, data } = validateReadingInput(req.body);
    if (error) return res.status(400).json({ error });

    const owned = await db.query('SELECT id FROM readings WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (!owned.rows[0]) return res.status(404).json({ error: 'Reading not found.' });

    const dayError = await checkDayRules(req.user.id, data, id);
    if (dayError) return res.status(409).json({ error: dayError });

    try {
      const { rows } = await db.query(
        `UPDATE readings SET reading_date = $1, slot = $2, value = $3, updated_at = now()
         WHERE id = $4 AND user_id = $5 RETURNING ${COLUMNS}`,
        [data.date, data.slot, data.value, id, req.user.id]
      );
      res.json({ reading: present(rows[0]) });
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: DUPLICATE_MSG(data.slot) });
      throw err;
    }
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = parseId(req);
    if (!id) return res.status(404).json({ error: 'Reading not found.' });

    const { rowCount } = await db.query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (!rowCount) return res.status(404).json({ error: 'Reading not found.' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, remove };
