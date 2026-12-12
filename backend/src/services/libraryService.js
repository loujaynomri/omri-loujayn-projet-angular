// A reader's personal library (table user_books). Every query is filtered by the owner's id.
const db = require('../db');
const HttpError = require('../utils/httpError');
const boards = require('./boardService');
const { displayDate } = require('../utils/dates');

const SORTS = { added: 'ub.date_added', title: 'b.title', author: 'a.name', rating: 'ub.rating', finished: 'ub.finish_date' };

const map = (r) => ({
  id: r.id,
  status: r.status,
  rating: r.rating,
  review: r.review,
  dateAdded: r.date_added,
  startDate: displayDate(r.start_date, r.start_precision),     // 'YYYY-MM' when only the month is known
  startPrecision: r.start_precision || 'day',
  finishDate: displayDate(r.finish_date, r.finish_precision),
  finishPrecision: r.finish_precision || 'day',
  book: { id: r.book_id, title: r.title, author: { id: r.author_id, name: r.author_name }, coverUrl: r.cover_url, publicationYear: r.publication_year },
  boardId: r.board_id || null,
  boardVisibility: r.board_visibility || null,
});

const SELECT = `SELECT ub.*, b.title, b.cover_url, b.publication_year, a.id AS author_id, a.name AS author_name,
    bd.id AS board_id, bd.visibility AS board_visibility
  FROM user_books ub
  JOIN books b ON b.id = ub.book_id
  JOIN authors a ON a.id = b.author_id
  LEFT JOIN boards bd ON bd.user_book_id = ub.id`;

async function listLibrary(userId, { status, q, sort = 'added', order = 'desc' }) {
  const where = ['ub.user_id = ?']; const params = [userId];
  if (status) { where.push('ub.status = ?'); params.push(status); }
  if (q) { const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`; where.push('(b.title LIKE ? OR a.name LIKE ?)'); params.push(like, like); }
  const [rows] = await db.query(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY ${SORTS[sort]} ${order === 'asc' ? 'ASC' : 'DESC'}, ub.id DESC`, params);
  return rows.map(map);
}

async function getEntry(userId, id) {
  const [rows] = await db.query(`${SELECT} WHERE ub.id = ?`, [id]);
  if (!rows.length) throw new HttpError(404, 'Library entry not found');
  // ownership check: someone else's entry is reported as 403
  if (rows[0].user_id !== userId) throw new HttpError(403, 'This library entry belongs to another reader');
  return map(rows[0]);
}

async function getEntryByBook(userId, bookId) {
  const [rows] = await db.query(`${SELECT} WHERE ub.user_id = ? AND ub.book_id = ?`, [userId, bookId]);
  return rows.length ? map(rows[0]) : null;
}

const today = () => new Date().toISOString().slice(0, 10);

// Rules linking the shelf and the dates (applied on create AND update):
//  - "Want to read": no dates at all
//  - "Currently reading": a start date, NO finish date yet; sending a finish date means the book is finished, so it moves to "Read"
//  - "Read": a finish date (today if none given)
function applyShelfRules(next, sent) {
  if (sent.finishDate && next.status === 'reading') next.status = 'read';
  if (next.status === 'tbr') {
    if (sent.startDate || sent.finishDate) throw new HttpError(400, 'Validation failed', [{ field: 'startDate', message: 'a book on the Want to read shelf has no start or finish date' }]);
    next.startDate = null; next.finishDate = null; next.startPrecision = 'day'; next.finishPrecision = 'day';
  } else if (next.status === 'reading') {
    next.finishDate = null; next.finishPrecision = 'day';
    if (!next.startDate) { next.startDate = today(); next.startPrecision = 'day'; }
  } else if (!next.finishDate) {
    next.finishDate = today(); next.finishPrecision = 'day';
  }
  return next;
}

// A reader cannot have started (or finished) a book before it came out. Only the release YEAR is stored,
// so the earliest accepted date is January 1st of that year. Called only for dates the reader actually sent.
function assertNotBeforeRelease(year, { startDate, finishDate }) {
  if (!year) return;
  const errors = [];
  if (startDate && startDate < `${year}-01-01`) errors.push({ field: 'startDate', message: `startDate cannot be before the book's release year (${year})` });
  if (finishDate && finishDate < `${year}-01-01`) errors.push({ field: 'finishDate', message: `finishDate cannot be before the book's release year (${year})` });
  if (errors.length) throw new HttpError(400, 'Validation failed', errors);
}

async function addToLibrary(userId, { bookId, status, rating, review, startDate, finishDate, startPrecision = 'day', finishPrecision = 'day' }) {
  const [book] = await db.query('SELECT id, publication_year FROM books WHERE id = ?', [bookId]);
  if (!book.length) throw new HttpError(404, 'Book not found');
  assertNotBeforeRelease(book[0].publication_year, { startDate, finishDate });
  const [dup] = await db.query('SELECT id FROM user_books WHERE user_id = ? AND book_id = ?', [userId, bookId]);
  if (dup.length) throw new HttpError(409, 'This book is already in your library');
  const next = applyShelfRules({ status, startDate: startDate ?? null, finishDate: finishDate ?? null, startPrecision, finishPrecision }, { startDate, finishDate });
  if (next.startDate && next.finishDate && next.finishDate < next.startDate) throw new HttpError(400, 'Validation failed', [{ field: 'finishDate', message: 'finishDate cannot be before startDate' }]);
  const [res] = await db.query(
    'INSERT INTO user_books (user_id, book_id, status, rating, review, start_date, start_precision, finish_date, finish_precision) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [userId, bookId, next.status, rating ?? null, review ?? null, next.startDate, next.startPrecision, next.finishDate, next.finishPrecision]);
  if (next.status !== 'tbr') await boards.ensureBoard(res.insertId);
  return getEntry(userId, res.insertId);
}

async function updateEntry(userId, id, value) {
  await getEntry(userId, id); // 404 / 403
  // work on the RAW stored values (a month is stored as a real date), not on the 'YYYY-MM' shown to the client
  const [[r]] = await db.query(`${SELECT} WHERE ub.id = ?`, [id]);
  assertNotBeforeRelease(r.publication_year, value);
  const current = { status: r.status, rating: r.rating, review: r.review, startDate: r.start_date, startPrecision: r.start_precision, finishDate: r.finish_date, finishPrecision: r.finish_precision };
  const next = applyShelfRules({ ...current, ...value }, value);
  if (next.startDate && next.finishDate && next.finishDate < next.startDate) throw new HttpError(400, 'Validation failed', [{ field: 'finishDate', message: 'finishDate cannot be before startDate' }]);
  await db.query('UPDATE user_books SET status = ?, rating = ?, review = ?, start_date = ?, start_precision = ?, finish_date = ?, finish_precision = ? WHERE id = ? AND user_id = ?',
    [next.status, next.rating, next.review, next.startDate, next.startPrecision, next.finishDate, next.finishPrecision, id, userId]);
  // the board follows the shelf: reading / read -> a board exists; tbr -> the board (quotes, songs, images) is deleted
  if (next.status === 'tbr') await boards.deleteBoardOfEntry(id); else await boards.ensureBoard(id);
  return getEntry(userId, id);
}

async function removeEntry(userId, id) {
  await getEntry(userId, id);
  await boards.deleteBoardOfEntry(id); // deletes the board and its image files
  await db.query('DELETE FROM user_books WHERE id = ? AND user_id = ?', [id, userId]);
}

// Public reviews of a book: only from readers whose shelf for that status is public.
async function publicReviews(bookId, limit = 20) {
  const [rows] = await db.query(
    `SELECT ub.id, ub.rating, ub.review, ub.finish_date, ub.date_added, u.username, u.avatar_path
     FROM user_books ub JOIN users u ON u.id = ub.user_id
     WHERE ub.book_id = ? AND (ub.rating IS NOT NULL OR ub.review IS NOT NULL)
       AND ((ub.status = 'read' AND u.read_visibility = 'public') OR (ub.status = 'tbr' AND u.tbr_visibility = 'public') OR (ub.status = 'reading' AND u.reading_visibility = 'public'))
     ORDER BY ub.date_added DESC LIMIT ?`, [bookId, limit]);
  return rows.map((r) => ({ id: r.id, rating: r.rating, review: r.review, date: r.finish_date || r.date_added, user: { username: r.username, avatarPath: r.avatar_path } }));
}

// CSV export of the logged-in reader's own library
async function exportCsv(userId) {
  const rows = await listLibrary(userId, {});
  const esc = (v) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = ['title,author,status,rating,date_added,start_date,finish_date,review'];
  rows.forEach((r) => lines.push([r.book.title, r.book.author.name, r.status, r.rating, String(r.dateAdded).slice(0, 10), r.startDate, r.finishDate, r.review].map(esc).join(',')));
  return lines.join('\n');
}

module.exports = { listLibrary, getEntry, getEntryByBook, addToLibrary, updateEntry, removeEntry, publicReviews, exportCsv };
