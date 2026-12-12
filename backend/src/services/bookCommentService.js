// Comments under a book: everybody can read them, only readers with an account can write them.
const db = require('../db');
const HttpError = require('../utils/httpError');

const map = (r, user) => ({
  id: r.id, body: r.body, createdAt: r.created_at, user: { username: r.username, avatarPath: r.avatar_path },
  canDelete: !!user && (user.id === r.user_id || user.role === 'admin'),
});

async function list(bookId, user) {
  const [rows] = await db.query(
    'SELECT c.id, c.user_id, c.body, c.created_at, u.username, u.avatar_path FROM book_comments c JOIN users u ON u.id = c.user_id WHERE c.book_id = ? ORDER BY c.id DESC LIMIT 200', [bookId]);
  return rows.map((r) => map(r, user));
}

async function add(bookId, user, body) {
  const [book] = await db.query('SELECT id FROM books WHERE id = ?', [bookId]);
  if (!book.length) throw new HttpError(404, 'Book not found');
  const [res] = await db.query('INSERT INTO book_comments (book_id, user_id, body) VALUES (?, ?, ?)', [bookId, user.id, body]);
  const [rows] = await db.query('SELECT c.id, c.user_id, c.body, c.created_at, u.username, u.avatar_path FROM book_comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?', [res.insertId]);
  return map(rows[0], user);
}

async function remove(bookId, id, user) {
  const [rows] = await db.query('SELECT user_id FROM book_comments WHERE id = ? AND book_id = ?', [id, bookId]);
  if (!rows.length) throw new HttpError(404, 'Comment not found');
  if (rows[0].user_id !== user.id && user.role !== 'admin') throw new HttpError(403, 'You cannot delete this comment');
  await db.query('DELETE FROM book_comments WHERE id = ?', [id]);
}

module.exports = { list, add, remove };
