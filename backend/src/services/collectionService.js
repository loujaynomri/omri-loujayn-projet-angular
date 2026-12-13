// Collections: themed lists of books ("Books for Autumn"), with likes.
// Privacy rule (same as boards): a private collection behaves as if it did not exist (404) for anyone but its owner.
const db = require('../db');
const HttpError = require('../utils/httpError');
const fs = require('fs');
const { removeUploadedFile } = require('./userService');

const MAX_COLLECTIONS = 50; // per reader
const MAX_BOOKS = 100;      // per collection

async function loadCollection(id) {
  const [rows] = await db.query(
    `SELECT c.*, u.username, u.avatar_path FROM collections c JOIN users u ON u.id = c.user_id WHERE c.id = ?`, [id]);
  if (!rows.length) throw new HttpError(404, 'Collection not found');
  return rows[0];
}
const canSee = (c, user) => c.visibility === 'public' || (user && user.id === c.user_id);

async function loadVisible(id, user) {
  const c = await loadCollection(id);
  if (!canSee(c, user)) throw new HttpError(404, 'Collection not found');
  return c;
}
async function loadOwned(id, user) {
  const c = await loadCollection(id);
  if (user.id !== c.user_id) {
    if (c.visibility === 'public') throw new HttpError(403, 'This collection belongs to another reader');
    throw new HttpError(404, 'Collection not found');
  }
  return c;
}

// number of books, 4 covers for the "stack" picture, likes, and "did I like it?" for a list of collections
async function stats(ids, userId) {
  const empty = { books: new Map(), covers: new Map(), likes: new Map(), liked: new Set() };
  if (!ids.length) return empty;
  const [bc] = await db.query('SELECT collection_id, COUNT(*) c FROM collection_books WHERE collection_id IN (?) GROUP BY collection_id', [ids]);
  const [cv] = await db.query(
    `SELECT cb.collection_id, b.id, b.title, b.cover_url FROM collection_books cb JOIN books b ON b.id = cb.book_id
     WHERE cb.collection_id IN (?) ORDER BY cb.collection_id, cb.display_order, b.id`, [ids]);
  const [lk] = await db.query('SELECT collection_id, COUNT(*) c FROM collection_likes WHERE collection_id IN (?) GROUP BY collection_id', [ids]);
  let liked = new Set();
  if (userId) { const [m] = await db.query('SELECT collection_id FROM collection_likes WHERE user_id = ? AND collection_id IN (?)', [userId, ids]); liked = new Set(m.map((x) => x.collection_id)); }
  const covers = new Map();
  for (const r of cv) {
    const list = covers.get(r.collection_id) || [];
    if (list.length < 4) list.push({ id: r.id, title: r.title, coverUrl: r.cover_url });
    covers.set(r.collection_id, list);
  }
  return { books: new Map(bc.map((x) => [x.collection_id, Number(x.c)])), covers, likes: new Map(lk.map((x) => [x.collection_id, Number(x.c)])), liked };
}

const toCard = (r, s, user) => ({
  id: r.id, title: r.title, description: r.description, coverUrl: r.cover_url, visibility: r.visibility, createdAt: r.created_at,
  bookCount: s.books.get(r.id) || 0, covers: s.covers.get(r.id) || [],
  owner: { username: r.username, avatarPath: r.avatar_path },
  likeCount: s.likes.get(r.id) || 0, likedByMe: s.liked.has(r.id), isOwner: !!user && user.id === r.user_id,
});

const SELECT = 'SELECT c.*, u.username, u.avatar_path FROM collections c JOIN users u ON u.id = c.user_id';

// ---------- lists ----------
// Public collections (only those with at least one book, so the community never shows empty shells)
async function listPublic(user, { sort = 'newest', q, page = 1, limit = 12 } = {}) {
  const where = ["c.visibility = 'public'", 'EXISTS (SELECT 1 FROM collection_books x WHERE x.collection_id = c.id)']; const params = [];
  if (q) { const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`; where.push('(c.title LIKE ? OR c.description LIKE ? OR u.username LIKE ?)'); params.push(like, like, like); }
  const base = `FROM collections c JOIN users u ON u.id = c.user_id LEFT JOIN (SELECT collection_id, COUNT(*) AS likes FROM collection_likes GROUP BY collection_id) lk ON lk.collection_id = c.id WHERE ${where.join(' AND ')}`;
  const [[total]] = await db.query(`SELECT COUNT(*) AS n ${base}`, params);
  const order = sort === 'liked' ? 'COALESCE(lk.likes, 0) DESC, c.id DESC' : 'c.id DESC';
  const [rows] = await db.query(`SELECT c.*, u.username, u.avatar_path ${base} ORDER BY ${order} LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]);
  const s = await stats(rows.map((r) => r.id), user && user.id);
  return { data: rows.map((r) => toCard(r, s, user)), page, limit, total: Number(total.n), totalPages: Math.max(1, Math.ceil(Number(total.n) / limit)) };
}

// All my collections (public and private). With ?bookId=, each one also says whether it already contains that book.
async function listMine(user, bookId) {
  const [rows] = await db.query(`${SELECT} WHERE c.user_id = ? ORDER BY c.id DESC`, [user.id]);
  const s = await stats(rows.map((r) => r.id), user.id);
  let has = new Set();
  if (bookId && rows.length) { const [m] = await db.query('SELECT collection_id FROM collection_books WHERE book_id = ? AND collection_id IN (?)', [bookId, rows.map((r) => r.id)]); has = new Set(m.map((x) => x.collection_id)); }
  return rows.map((r) => ({ ...toCard(r, s, user), ...(bookId ? { hasBook: has.has(r.id) } : {}) }));
}

// The public (non-empty) collections of one reader, for their profile
async function listOfReader(user, username) {
  const [u] = await db.query('SELECT id FROM users WHERE username = ?', [username]);
  if (!u.length) throw new HttpError(404, 'Reader not found');
  const [rows] = await db.query(
    `${SELECT} WHERE c.user_id = ? AND c.visibility = 'public' AND EXISTS (SELECT 1 FROM collection_books x WHERE x.collection_id = c.id) ORDER BY c.id DESC LIMIT 50`, [u[0].id]);
  const s = await stats(rows.map((r) => r.id), user && user.id);
  return rows.map((r) => toCard(r, s, user));
}

// ---------- one collection ----------
async function detail(c, user) {
  const [books] = await db.query(
    `SELECT b.id, b.title, b.cover_url, b.publication_year, a.id AS author_id, a.name AS author_name
     FROM collection_books cb JOIN books b ON b.id = cb.book_id JOIN authors a ON a.id = b.author_id
     WHERE cb.collection_id = ? ORDER BY cb.display_order, b.id`, [c.id]);
  const s = await stats([c.id], user && user.id);
  return {
    ...toCard(c, s, user),
    books: books.map((b) => ({ id: b.id, title: b.title, author: { id: b.author_id, name: b.author_name }, coverUrl: b.cover_url, publicationYear: b.publication_year })),
  };
}
async function getCollection(id, user) { return detail(await loadVisible(id, user), user); }

async function createCollection(user, { title, description, visibility }) {
  const [[n]] = await db.query('SELECT COUNT(*) AS n FROM collections WHERE user_id = ?', [user.id]);
  if (Number(n.n) >= MAX_COLLECTIONS) throw new HttpError(409, `You can have at most ${MAX_COLLECTIONS} collections`);
  const [r] = await db.query('INSERT INTO collections (user_id, title, description, visibility) VALUES (?, ?, ?, ?)',
    [user.id, title, description ?? null, visibility || 'public']);
  return getCollection(r.insertId, user);
}

const COLUMNS = { title: 'title', description: 'description', visibility: 'visibility' };
async function updateCollection(id, user, value) {
  await loadOwned(id, user);
  const sets = []; const params = [];
  for (const [k, col] of Object.entries(COLUMNS)) if (value[k] !== undefined) { sets.push(`${col} = ?`); params.push(value[k]); }
  if (sets.length) await db.query(`UPDATE collections SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
  return getCollection(id, user);
}

// the owner or an administrator (moderation) can delete
async function deleteCollection(id, user) {
  const c = await loadCollection(id);
  if (user.id !== c.user_id && user.role !== 'admin') {
    if (c.visibility === 'public') throw new HttpError(403, 'This collection belongs to another reader');
    throw new HttpError(404, 'Collection not found');
  }
  await db.query('DELETE FROM collections WHERE id = ?', [id]); // its books-links and likes go with it (ON DELETE CASCADE)
  removeUploadedFile(c.cover_url); // and its cover picture file
}

// ---------- cover picture (an image file chosen by the owner) ----------
// The owner is checked BEFORE the file is accepted, so nothing is written to disk for someone else's collection.
async function assertOwner(id, user) { await loadOwned(id, user); }

async function setCover(id, user, file) {
  let c;
  try { c = await loadOwned(id, user); } catch (e) { fs.unlink(file.path, () => {}); throw e; }
  await db.query('UPDATE collections SET cover_url = ? WHERE id = ?', [`/uploads/${file.filename}`, id]);
  removeUploadedFile(c.cover_url); // the previous picture file disappears
  return getCollection(id, user);
}

async function removeCover(id, user) {
  const c = await loadOwned(id, user);
  await db.query('UPDATE collections SET cover_url = NULL WHERE id = ?', [id]);
  removeUploadedFile(c.cover_url);
  return getCollection(id, user);
}

// ---------- books inside a collection ----------
async function addBook(id, user, bookId) {
  const c = await loadOwned(id, user);
  const [b] = await db.query('SELECT id FROM books WHERE id = ?', [bookId]);
  if (!b.length) throw new HttpError(404, 'Book not found');
  const [[n]] = await db.query('SELECT COUNT(*) AS n, COALESCE(MAX(display_order), 0) AS top FROM collection_books WHERE collection_id = ?', [id]);
  if (Number(n.n) >= MAX_BOOKS) throw new HttpError(409, `A collection holds at most ${MAX_BOOKS} books`);
  const [dup] = await db.query('SELECT 1 FROM collection_books WHERE collection_id = ? AND book_id = ?', [id, bookId]);
  if (dup.length) throw new HttpError(409, 'This book is already in the collection');
  await db.query('INSERT INTO collection_books (collection_id, book_id, display_order) VALUES (?, ?, ?)', [id, bookId, Number(n.top) + 1]);
  return detail(c, user);
}

async function removeBook(id, user, bookId) {
  await loadOwned(id, user);
  const [r] = await db.query('DELETE FROM collection_books WHERE collection_id = ? AND book_id = ?', [id, bookId]);
  if (!r.affectedRows) throw new HttpError(404, 'This book is not in the collection');
}

// the new order is the list of ALL the book ids of the collection, in the wanted order
async function reorder(id, user, bookIds) {
  const c = await loadOwned(id, user);
  const [rows] = await db.query('SELECT book_id FROM collection_books WHERE collection_id = ?', [id]);
  const current = new Set(rows.map((r) => r.book_id));
  if (bookIds.length !== current.size || new Set(bookIds).size !== bookIds.length || !bookIds.every((b) => current.has(b))) {
    throw new HttpError(400, 'bookIds must list every book of the collection exactly once');
  }
  for (let i = 0; i < bookIds.length; i++) {
    await db.query('UPDATE collection_books SET display_order = ? WHERE collection_id = ? AND book_id = ?', [i + 1, id, bookIds[i]]);
  }
  return detail(c, user);
}

// ---------- likes ----------
async function setLike(id, user, liked) {
  await loadVisible(id, user);
  if (liked) await db.query('INSERT IGNORE INTO collection_likes (user_id, collection_id) VALUES (?, ?)', [user.id, id]);
  else await db.query('DELETE FROM collection_likes WHERE user_id = ? AND collection_id = ?', [user.id, id]);
  const [c] = await db.query('SELECT COUNT(*) c FROM collection_likes WHERE collection_id = ?', [id]);
  return { liked, likeCount: Number(c[0].c) };
}

module.exports = { listPublic, listMine, listOfReader, getCollection, createCollection, updateCollection, deleteCollection, assertOwner, setCover, removeCover, addBook, removeBook, reorder, setLike };
