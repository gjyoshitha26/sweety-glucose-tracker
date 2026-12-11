// Slot keys are stored in the database; labels are shown to the user.
const SLOT_LABELS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

const SLOTS = Object.keys(SLOT_LABELS);
const MAX_READINGS_PER_DAY = SLOTS.length;
const MIN_VALUE = 40;
const MAX_VALUE = 600;

module.exports = { SLOT_LABELS, SLOTS, MAX_READINGS_PER_DAY, MIN_VALUE, MAX_VALUE };
