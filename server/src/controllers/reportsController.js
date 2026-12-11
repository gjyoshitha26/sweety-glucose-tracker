const db = require('../db');
const { SLOT_LABELS } = require('../constants/slots');
const { isValidDateString, todayString } = require('../validation/readings');
const { getReportRanges, buildStats } = require('../services/reports');

const SLOT_ORDER = { morning: 1, after_breakfast: 2, after_lunch: 3, after_dinner: 4 };

// GET /reports?date=YYYY-MM-DD  (date defaults to today)
async function getReports(req, res, next) {
  try {
    const date = req.query.date === undefined ? todayString() : req.query.date;
    if (!isValidDateString(date)) {
      return res.status(400).json({ error: 'Please select a valid date.' });
    }
    if (date > todayString()) {
      return res.status(400).json({ error: 'Date cannot be in the future.' });
    }

    const ranges = getReportRanges(date);

    // One query covers all three reports: previous month start .. selected date.
    const { rows } = await db.query(
      `SELECT id, to_char(reading_date, 'YYYY-MM-DD') AS date, slot, value
       FROM readings
       WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
      [req.user.id, ranges.previousMonth.from, date]
    );

    const inRange = ({ from, to }) => rows.filter((r) => r.date >= from && r.date <= to);

    const dailyRows = inRange(ranges.daily).sort((a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot]);

    res.json({
      date,
      daily: {
        range: ranges.daily,
        stats: buildStats(dailyRows.map((r) => r.value)),
        readings: dailyRows.map((r) => ({ id: r.id, slot: r.slot, slotLabel: SLOT_LABELS[r.slot], value: r.value })),
      },
      monthToDate: {
        range: ranges.monthToDate,
        stats: buildStats(inRange(ranges.monthToDate).map((r) => r.value)),
      },
      previousMonth: {
        range: ranges.previousMonth,
        stats: buildStats(inRange(ranges.previousMonth).map((r) => r.value)),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getReports };
