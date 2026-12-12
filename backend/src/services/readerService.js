// Other readers: public profile and public shelves (reached by clicking a username). Everything here respects the privacy choices of the reader.
const db = require('../db');
const HttpError = require('../utils/httpError');
const { displayDate } = require('../utils/dates');

const SHELF_FIELD = { read: 'read_visibility', reading: 'reading_visibility', tbr: 'tbr_visibility' };

async function loadReader(username) {
  const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
  if (!rows.length) throw new HttpError(404, 'Reader not found');
  return rows[0];
}

// Profile: who they are + how many books are on each PUBLIC shelf (a private shelf shows no number at all)
async function getProfile(username) {
  const u = await loadReader(username);
  const [counts] = await db.query('SELECT status, COUNT(*) AS n FROM user_books WHERE user_id = ? GROUP BY status', [u.id]);
  const n = Object.fromEntries(counts.map((c) => [c.status, Number(c.n)]));
  const [[boards]] = await db.query(
    `SELECT COUNT(*) AS n FROM boards bd JOIN user_books ub ON ub.id = bd.user_book_id WHERE ub.user_id = ? AND bd.visibility = 'public'`, [u.id]);
  const shelves = {};
  for (const [status, col] of Object.entries(SHELF_FIELD)) shelves[status] = u[col] === 'public' ? { public: true, count: n[status] || 0 } : { public: false, count: null };
  return { username: u.username, avatarPath: u.avatar_path, bio: u.bio, createdAt: u.created_at, publicBoards: Number(boards.n), shelves };
}

// The books of one PUBLIC shelf of a reader
async function getShelf(username, status) {
  const u = await loadReader(username);
  if (u[SHELF_FIELD[status]] !== 'public') return { public: false, entries: [] };
  const [rows] = await db.query(
    `SELECT ub.id, ub.rating, ub.start_date, ub.start_precision, ub.finish_date, ub.finish_precision, ub.date_added,
            b.id AS book_id, b.title, b.cover_url, a.name AS author_name
     FROM user_books ub JOIN books b ON b.id = ub.book_id JOIN authors a ON a.id = b.author_id
     WHERE ub.user_id = ? AND ub.status = ? ORDER BY COALESCE(ub.finish_date, ub.start_date, DATE(ub.date_added)) DESC, ub.id DESC LIMIT 200`, [u.id, status]);
  return {
    public: true,
    entries: rows.map((r) => ({
      id: r.id, rating: r.rating,
      startDate: displayDate(r.start_date, r.start_precision), finishDate: displayDate(r.finish_date, r.finish_precision),
      book: { id: r.book_id, title: r.title, author: r.author_name, coverUrl: r.cover_url },
    })),
  };
}

module.exports = { getProfile, getShelf };
