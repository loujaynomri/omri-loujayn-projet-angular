// Server-side validation for the yearly reading challenge (the API never trusts the client).
const MIN_YEAR = 2000;

function validateYear(raw, now = new Date()) {
  const year = Number(raw);
  const max = now.getUTCFullYear() + 1;
  if (!Number.isInteger(year) || year < MIN_YEAR || year > max) return { errors: [{ field: 'year', message: `year must be a whole number between ${MIN_YEAR} and ${max}` }] };
  return { errors: [], value: { year } };
}

// A goal can be set (or changed) for this year or the next one. Past years are history.
function validateGoal(body, year, now = new Date()) {
  const errors = [];
  const b = body && typeof body === 'object' ? body : {};
  if (!Number.isInteger(b.goal) || b.goal < 1 || b.goal > 1000) errors.push({ field: 'goal', message: 'goal must be a whole number between 1 and 1000' });
  if (year < now.getUTCFullYear()) errors.push({ field: 'year', message: 'a goal can only be set for this year or the next one' });
  return { errors, value: { goal: b.goal } };
}

module.exports = { validateYear, validateGoal, MIN_YEAR };
