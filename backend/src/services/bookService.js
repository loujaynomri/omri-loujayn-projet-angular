// All SQL for books lives here. Routes call these functions and never write SQL themselves.
const db = require('../db');
const HttpError = require('../utils/httpError');

// Community rating = average of the readers' ratings (user_books). Until readers rate a book, we show the dataset's rating.
const COMMUNITY = `LEFT JOIN (
    SELECT book_id, AVG(rating) AS avg_rating, COUNT(rating) AS cnt
    FROM user_books WHERE rating IS NOT NULL GROUP BY book_id
  ) cr ON cr.book_id = b.id`;
const RATING = 'COALESCE(cr.avg_rating, b.dataset_rating)';
const RATINGS_COUNT = 'IF(cr.cnt > 0, cr.cnt, b.dataset_ratings_count)';

const SUMMARY_COLUMNS = `b.id, b.title, b.publication_year, b.language, b.cover_url, b.is_trending,
  a.id AS author_id, a.name AS author_name, ${RATING} AS rating, ${RATINGS_COUNT} AS ratings_count`;

const SORTS = {
  popular: RATINGS_COUNT,
  rating: RATING,
  title: 'b.title',
  year: 'b.publication_year',
  added: 'b.id',
};

const round2 = (v) => (v === null || v === undefined ? null : Math.round(Number(v) * 100) / 100);

function mapSummary(r, genres) {
  return {
    id: r.id,
    title: r.title,
    author: { id: r.author_id, name: r.author_name },
    publicationYear: r.publication_year,
    language: r.language,
    coverUrl: r.cover_url,
    isTrending: !!r.is_trending,
    rating: round2(r.rating),
    ratingsCount: Number(r.ratings_count) || 0,
    genres: genres || [],
  };
}

// Adds the genre names to a list of book rows with one extra query (instead of one per book)
async function withGenres(rows) {
  if (!rows.length) return [];
  const [links] = await db.query(
    `SELECT bg.book_id, g.name FROM book_genres bg JOIN genres g ON g.id = bg.genre_id WHERE bg.book_id IN (?) ORDER BY g.name`,
    [rows.map((r) => r.id)]
  );
  const byBook = new Map();
  links.forEach((l) => { if (!byBook.has(l.book_id)) byBook.set(l.book_id, []); byBook.get(l.book_id).push(l.name); });
  return rows.map((r) => mapSummary(r, byBook.get(r.id)));
}

const likeEscape = (s) => s.replace(/[\\%_]/g, '\\$&');

// ---------- list with search, filters, sorting and pagination ----------
async function listBooks({ q, genres, author, year, yearFrom, yearTo, language, minRating, trending, sort, order, page, limit }) {
  const where = [];
  const params = [];

  if (q) {
    const like = `%${likeEscape(q)}%`;
    where.push('(b.title LIKE ? OR a.name LIKE ? OR b.isbn = ?)');
    params.push(like, like, q.replace(/[-\s]/g, ''));
  }
  if (genres && genres.length) {
    where.push(`EXISTS (SELECT 1 FROM book_genres bg JOIN genres g ON g.id = bg.genre_id WHERE bg.book_id = b.id AND g.name IN (?))`);
    params.push(genres);
  }
  if (author) { where.push('a.name LIKE ?'); params.push(`%${likeEscape(author)}%`); }
  if (year !== undefined) { where.push('b.publication_year = ?'); params.push(year); } // exact year wins over the range
  else {
    if (yearFrom !== undefined) { where.push('b.publication_year >= ?'); params.push(yearFrom); }
    if (yearTo !== undefined) { where.push('b.publication_year <= ?'); params.push(yearTo); }
  }
  if (language) { where.push('b.language = ?'); params.push(language); }
  if (minRating !== undefined) { where.push(`${RATING} >= ?`); params.push(minRating); }
  if (trending) where.push('b.is_trending = 1');

  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const from = `FROM books b JOIN authors a ON a.id = b.author_id ${COMMUNITY}`;

  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total ${from} ${whereSql}`, params);
  const direction = order === 'asc' ? 'ASC' : 'DESC';
  const [rows] = await db.query(
    `SELECT ${SUMMARY_COLUMNS} ${from} ${whereSql} ORDER BY ${SORTS[sort]} ${direction}, b.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  );
  return { data: await withGenres(rows), page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

// ---------- summaries by id (keeps the order of the ids) ----------
async function summariesByIds(ids) {
  if (!ids.length) return [];
  const [rows] = await db.query(`SELECT ${SUMMARY_COLUMNS} FROM books b JOIN authors a ON a.id = b.author_id ${COMMUNITY} WHERE b.id IN (?)`, [ids]);
  const list = await withGenres(rows);
  return ids.map((id) => list.find((b) => b.id === id)).filter(Boolean);
}

async function trendingBooks(limit) {
  const [rows] = await db.query(
    `SELECT ${SUMMARY_COLUMNS} FROM books b JOIN authors a ON a.id = b.author_id ${COMMUNITY}
     WHERE b.is_trending = 1 ORDER BY b.id DESC LIMIT ?`, [limit]);
  return withGenres(rows);
}

// ---------- random books the reader has not shelved yet (the "pick your next read" games) ----------
// Never returns a book that is already in the reader's library, whatever the shelf (Want to read, Currently reading, Read).
async function randomUnshelved(userId, limit) {
  const [rows] = await db.query(
    `SELECT ${SUMMARY_COLUMNS} FROM books b JOIN authors a ON a.id = b.author_id ${COMMUNITY}
     WHERE b.id NOT IN (SELECT book_id FROM user_books WHERE user_id = ?) ORDER BY RAND() LIMIT ?`, [userId, limit]);
  return withGenres(rows);
}

// ---------- one book with all its details ----------
async function getBook(id) {
  const [rows] = await db.query(
    `SELECT ${SUMMARY_COLUMNS}, b.description, b.isbn, b.created_at, a.biography AS author_biography,
            b.dataset_rating AS ds_rating, b.dataset_ratings_count AS ds_count, cr.avg_rating AS curio_rating, cr.cnt AS curio_count
     FROM books b JOIN authors a ON a.id = b.author_id ${COMMUNITY} WHERE b.id = ?`, [id]);
  if (!rows.length) return null;
  const r = rows[0];
  const [genres] = await db.query(
    `SELECT g.id, g.name FROM book_genres bg JOIN genres g ON g.id = bg.genre_id WHERE bg.book_id = ? ORDER BY g.name`, [id]);
  const book = mapSummary(r, genres.map((g) => g.name));
  return {
    ...book,
    author: { id: r.author_id, name: r.author_name, biography: r.author_biography },
    description: r.description,
    isbn: r.isbn,
    createdAt: r.created_at,
    // the two ratings, each on its own: the one that comes with the catalogue (the CSV) and the average of Curio readers
    datasetRating: round2(r.ds_rating),
    datasetRatingsCount: Number(r.ds_count) || 0,
    curioRating: round2(r.curio_rating),
    curioRatingsCount: Number(r.curio_count) || 0,
  };
}

// ---------- most popular authors (the "Famous authors" box): by the number of ratings of their books, with their real number of books ----------
async function topAuthors(limit) {
  const [rows] = await db.query(
    `SELECT a.id, a.name, COUNT(b.id) AS book_count, COALESCE(SUM(b.dataset_ratings_count), 0) AS ratings
     FROM authors a JOIN books b ON b.author_id = a.id
     GROUP BY a.id, a.name ORDER BY ratings DESC, a.name LIMIT ?`, [limit]);
  return rows.map((r) => ({ id: r.id, name: r.name, bookCount: Number(r.book_count) }));
}

// ---------- related books: those sharing the most genres ----------
async function relatedBooks(id, limit) {
  const [rows] = await db.query(
    `SELECT bg.book_id, COUNT(*) AS shared
     FROM book_genres bg JOIN books b ON b.id = bg.book_id
     WHERE bg.book_id <> ? AND bg.genre_id IN (SELECT genre_id FROM book_genres WHERE book_id = ?)
     GROUP BY bg.book_id
     ORDER BY shared DESC, MAX(b.dataset_ratings_count) DESC, bg.book_id
     LIMIT ?`, [id, id, limit]);
  return summariesByIds(rows.map((r) => r.book_id));
}

async function listGenres() {
  const [rows] = await db.query(
    `SELECT g.id, g.name, COUNT(bg.book_id) AS book_count
     FROM genres g LEFT JOIN book_genres bg ON bg.genre_id = g.id GROUP BY g.id, g.name ORDER BY book_count DESC, g.name`);
  return rows.map((r) => ({ id: r.id, name: r.name, bookCount: Number(r.book_count) }));
}

// ---------- create / update / delete (admin) ----------
async function findOrCreateAuthor(conn, name) {
  const [rows] = await conn.query('SELECT id FROM authors WHERE name = ?', [name]);
  if (rows.length) return rows[0].id;
  const [res] = await conn.query('INSERT INTO authors (name) VALUES (?)', [name]);
  return res.insertId;
}

async function resolveGenres(conn, names) {
  if (!names.length) return [];
  const [rows] = await conn.query('SELECT id, name FROM genres WHERE name IN (?)', [names]);
  const known = new Set(rows.map((r) => r.name.toLowerCase()));
  const unknown = names.filter((n) => !known.has(n.toLowerCase()));
  if (unknown.length) throw new HttpError(400, 'Validation failed', [{ field: 'genres', message: `unknown genre(s): ${unknown.join(', ')}` }]);
  return rows.map((r) => r.id);
}

async function assertNoDuplicate(conn, title, authorId, exceptId) {
  const [dup] = await conn.query('SELECT id FROM books WHERE title = ? AND author_id = ? AND id <> ?', [title, authorId, exceptId || 0]);
  if (dup.length) throw new HttpError(409, 'This author already has a book with that title');
}

async function inTransaction(work) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

async function createBook(v) {
  const id = await inTransaction(async (conn) => {
    const authorId = await findOrCreateAuthor(conn, v.authorName);
    await assertNoDuplicate(conn, v.title, authorId);
    const genreIds = await resolveGenres(conn, v.genres);
    const [res] = await conn.query(
      `INSERT INTO books (title, author_id, description, isbn, publication_year, language, cover_url, is_trending)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [v.title, authorId, v.description, v.isbn, v.publicationYear, v.language, v.coverUrl, v.isTrending ? 1 : 0]);
    if (genreIds.length) await conn.query('INSERT INTO book_genres (book_id, genre_id) VALUES ?', [genreIds.map((g) => [res.insertId, g])]);
    return res.insertId;
  });
  return getBook(id);
}

async function updateBook(id, v) {
  const found = await inTransaction(async (conn) => {
    const [exists] = await conn.query('SELECT id FROM books WHERE id = ? FOR UPDATE', [id]);
    if (!exists.length) return false;
    const authorId = await findOrCreateAuthor(conn, v.authorName);
    await assertNoDuplicate(conn, v.title, authorId, id);
    const genreIds = await resolveGenres(conn, v.genres);
    await conn.query(
      `UPDATE books SET title = ?, author_id = ?, description = ?, isbn = ?, publication_year = ?, language = ?, cover_url = ?, is_trending = ? WHERE id = ?`,
      [v.title, authorId, v.description, v.isbn, v.publicationYear, v.language, v.coverUrl, v.isTrending ? 1 : 0, id]);
    await conn.query('DELETE FROM book_genres WHERE book_id = ?', [id]);
    if (genreIds.length) await conn.query('INSERT INTO book_genres (book_id, genre_id) VALUES ?', [genreIds.map((g) => [id, g])]);
    return true;
  });
  return found ? getBook(id) : null;
}

async function deleteBook(id) {
  const [res] = await db.query('DELETE FROM books WHERE id = ?', [id]);
  return res.affectedRows > 0;   // related rows (genres links, library entries...) are removed by ON DELETE CASCADE
}

module.exports = {
  topAuthors, randomUnshelved, listBooks, trendingBooks, getBook, relatedBooks, listGenres, createBook, updateBook, deleteBook };
