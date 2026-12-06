// Server-side validation of the body sent to POST / PUT /api/books.
// Angular's reactive forms validate too, but the API must never trust the client.
const CURRENT_YEAR = new Date().getFullYear();

function validateBook(body) {
  const errors = [];
  const value = {};
  const b = body && typeof body === 'object' ? body : {};
  const fail = (field, message) => errors.push({ field, message });

  // title (required)
  if (typeof b.title !== 'string' || !b.title.trim()) fail('title', 'title is required');
  else if (b.title.trim().length > 255) fail('title', 'title must be at most 255 characters');
  else value.title = b.title.trim();

  // authorName (required)
  if (typeof b.authorName !== 'string' || !b.authorName.trim()) fail('authorName', 'authorName is required');
  else if (b.authorName.trim().length > 150) fail('authorName', 'authorName must be at most 150 characters');
  else value.authorName = b.authorName.trim();

  // description (optional)
  if (b.description !== undefined && b.description !== null) {
    if (typeof b.description !== 'string' || b.description.length > 5000) fail('description', 'description must be text of at most 5000 characters');
    else value.description = b.description.trim() || null;
  } else value.description = null;

  // isbn (optional, 10 or 13 digits)
  if (b.isbn !== undefined && b.isbn !== null && b.isbn !== '') {
    const digits = String(b.isbn).replace(/[-\s]/g, '');
    if (!/^(\d{9}[\dXx]|\d{13})$/.test(digits)) fail('isbn', 'isbn must have 10 or 13 digits');
    else value.isbn = digits;
  } else value.isbn = null;

  // publicationYear (optional)
  if (b.publicationYear !== undefined && b.publicationYear !== null && b.publicationYear !== '') {
    const y = Number(b.publicationYear);
    if (!Number.isInteger(y) || y < -3000 || y > CURRENT_YEAR + 1) fail('publicationYear', `publicationYear must be a year between -3000 and ${CURRENT_YEAR + 1}`);
    else value.publicationYear = y;
  } else value.publicationYear = null;

  // language (optional, default English)
  if (b.language !== undefined && b.language !== null && b.language !== '') {
    if (typeof b.language !== 'string' || b.language.trim().length > 30) fail('language', 'language must be text of at most 30 characters');
    else value.language = b.language.trim();
  } else value.language = 'English';

  // coverUrl (optional, http/https)
  if (b.coverUrl !== undefined && b.coverUrl !== null && b.coverUrl !== '') {
    let ok = typeof b.coverUrl === 'string' && b.coverUrl.length <= 500;
    if (ok) { try { ok = ['http:', 'https:'].includes(new URL(b.coverUrl).protocol); } catch { ok = false; } }
    if (!ok) fail('coverUrl', 'coverUrl must be an http(s) URL of at most 500 characters');
    else value.coverUrl = b.coverUrl;
  } else value.coverUrl = null;

  // isTrending (optional boolean)
  if (b.isTrending !== undefined) {
    if (typeof b.isTrending !== 'boolean') fail('isTrending', 'isTrending must be true or false');
    else value.isTrending = b.isTrending;
  } else value.isTrending = false;

  // genres (optional array of names)
  if (b.genres !== undefined && b.genres !== null) {
    if (!Array.isArray(b.genres) || b.genres.length > 6 || b.genres.some((g) => typeof g !== 'string' || !g.trim() || g.length > 60)) {
      fail('genres', 'genres must be a list of at most 6 genre names');
    } else value.genres = [...new Set(b.genres.map((g) => g.trim()))];
  } else value.genres = [];

  return { errors, value };
}

module.exports = { validateBook };
