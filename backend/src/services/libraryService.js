// A reader's personal library (table user_books). Every query is filtered by the owner's id.
const db = require('../db');
const HttpError = require('../utils/httpError');

const SORTS = { added: 'ub.date_added', title: 'b.title', author: 'a.name', rating: 'ub.rating', finished: 'ub.finish_date' };

const map = (r) => ({
  id: r.id,
  status: r.status,
  rating: r.rating,
  review: r.review,
  dateAdded: r.date_added,
  startDate: r.start_date,
  finishDate: r.finish_date,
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

async function addToLibrary(userId, { bookId, status, rating, review, startDate, finishDate }) {
  const [book] = await db.query('SELECT id FROM books WHERE id = ?', [bookId]);
  if (!book.length) throw new HttpError(404, 'Book not found');
  const [dup] = await db.query('SELECT id FROM user_books WHERE user_id = ? AND book_id = ?', [userId, bookId]);
  if (dup.length) throw new HttpError(409, 'This book is already in your library');
  // sensible default dates when the shelf implies them
  if (status === 'reading' && !startDate) startDate = today();
  if (status === 'read' && !finishDate) finishDate = today();
  const [res] = await db.query(
    'INSERT INTO user_books (user_id, book_id, status, rating, review, start_date, finish_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [userId, bookId, status, rating ?? null, review ?? null, startDate ?? null, finishDate ?? null]);
  return getEntry(userId, res.insertId);
}

async function updateEntry(userId, id, value) {
  const current = await getEntry(userId, id); // 404 / 403
  const next = { ...current, ...value };
  // moving to another shelf fills in the matching date if the reader did not give one
  if (value.status === 'reading' && !next.startDate) next.startDate = today();
  if (value.status === 'read' && !next.finishDate) next.finishDate = today();
  if (next.startDate && next.finishDate && next.finishDate < next.startDate) throw new HttpError(400, 'Validation failed', [{ field: 'finishDate', message: 'finishDate cannot be before startDate' }]);
  await db.query('UPDATE user_books SET status = ?, rating = ?, review = ?, start_date = ?, finish_date = ? WHERE id = ? AND user_id = ?',
    [next.status, next.rating, next.review, next.startDate, next.finishDate, id, userId]);
  return getEntry(userId, id);
}

async function removeEntry(userId, id) {
  await getEntry(userId, id);
  await db.query('DELETE FROM user_books WHERE id = ? AND user_id = ?', [id, userId]); // the board is deleted by ON DELETE CASCADE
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