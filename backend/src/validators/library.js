const { isDate } = require('./common');
const STATUSES = ['tbr', 'reading', 'read'];

// Latest date accepted: today + 1 day. The extra day avoids refusing a reader whose local date is
// already "tomorrow" compared to the server clock (time zones).
function latestAllowedDate() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

// body of POST (create=true) and PATCH (create=false) /api/me/library
function validateLibraryEntry(body, create) {
  const errors = [];
  const value = {};
  const b = body && typeof body === 'object' ? body : {};
  const fail = (field, message) => errors.push({ field, message });

  if (create) {
    if (!Number.isInteger(b.bookId) || b.bookId < 1) fail('bookId', 'bookId must be a positive integer');
    else value.bookId = b.bookId;
  }
  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) fail('status', 'status must be tbr, reading or read');
    else value.status = b.status;
  } else if (create) value.status = 'tbr';

  if (b.rating !== undefined) {
    if (b.rating === null) value.rating = null;
    else if (!Number.isInteger(b.rating) || b.rating < 1 || b.rating > 5) fail('rating', 'rating must be an integer from 1 to 5 (or null)');
    else value.rating = b.rating;
  }
  if (b.review !== undefined) {
    if (b.review === null || b.review === '') value.review = null;
    else if (typeof b.review !== 'string' || b.review.length > 5000) fail('review', 'review must be text of at most 5000 characters');
    else value.review = b.review.trim();
  }
  for (const f of ['startDate', 'finishDate']) {
    if (b[f] === undefined) continue;
    if (b[f] === null || b[f] === '') value[f] = null;
    else if (!isDate(b[f])) fail(f, `${f} must be a date like 2026-12-31 (or null)`);
    else if (b[f] > latestAllowedDate()) fail(f, `${f} cannot be in the future`);
    else value[f] = b[f];
  }
  if (value.startDate && value.finishDate && value.finishDate < value.startDate) fail('finishDate', 'finishDate cannot be before startDate');
  if (!create && !Object.keys(value).length && !errors.length) fail('body', 'send at least one field to update');
  return { errors, value };
}
module.exports = { validateLibraryEntry };
