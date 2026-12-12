// Boards (the scrapbook of one reader for one book): quotes, images, soundtracks, comments and likes.
// Privacy rule used everywhere: a private board behaves as if it did not exist (404) for anyone but its owner.
const db = require('../db');
const fs = require('fs');
const HttpError = require('../utils/httpError');
const { removeUploadedFile } = require('./userService');
const { displayDate } = require('../utils/dates');

const MAX_IMAGES = 6;

// Loads a board with its owner and book. Throws 404.
async function loadBoard(id) {
  const [rows] = await db.query(
    `SELECT bd.*, ub.user_id AS owner_id, ub.id AS ub_id, ub.rating, ub.review, ub.status, ub.start_date, ub.start_precision, ub.finish_date, ub.finish_precision,
            b.id AS book_id, b.title AS book_title, b.cover_url, a.name AS author_name, u.username, u.avatar_path
     FROM boards bd JOIN user_books ub ON ub.id = bd.user_book_id
     JOIN books b ON b.id = ub.book_id JOIN authors a ON a.id = b.author_id JOIN users u ON u.id = ub.user_id
     WHERE bd.id = ?`, [id]);
  if (!rows.length) throw new HttpError(404, 'Board not found');
  return rows[0];
}

// Can this user see the board? (owner, or public board)
const canSee = (board, user) => board.visibility === 'public' || (user && user.id === board.owner_id);

async function loadVisible(id, user) {
  const board = await loadBoard(id);
  if (!canSee(board, user)) throw new HttpError(404, 'Board not found'); // private = does not exist
  return board;
}
async function loadOwned(id, user) {
  const board = await loadBoard(id);
  if (user.id !== board.owner_id) {
    if (board.visibility === 'public') throw new HttpError(403, 'This board belongs to another reader');
    throw new HttpError(404, 'Board not found');
  }
  return board;
}

const mapQuote = (q) => ({ id: q.id, quoteText: q.quote_text, pageNumber: q.page_number, personalNote: q.personal_note, style: q.style });
const mapImage = (i) => ({ id: i.id, filePath: i.file_path, altText: i.alt_text, caption: i.caption, displayOrder: i.display_order });
const mapSound = (s) => ({ id: s.id, spotifyUrl: s.spotify_url, title: s.title, description: s.description, mediaType: s.media_type });

async function counts(boardIds, userId) {
  if (!boardIds.length) return { likes: new Map(), comments: new Map(), liked: new Set() };
  const [l] = await db.query('SELECT board_id, COUNT(*) c FROM board_likes WHERE board_id IN (?) GROUP BY board_id', [boardIds]);
  const [c] = await db.query('SELECT board_id, COUNT(*) c FROM board_comments WHERE board_id IN (?) GROUP BY board_id', [boardIds]);
  let liked = new Set();
  if (userId) { const [m] = await db.query('SELECT board_id FROM board_likes WHERE user_id = ? AND board_id IN (?)', [userId, boardIds]); liked = new Set(m.map((x) => x.board_id)); }
  return { likes: new Map(l.map((x) => [x.board_id, Number(x.c)])), comments: new Map(c.map((x) => [x.board_id, Number(x.c)])), liked };
}

async function getBoard(id, user) {
  const b = await loadVisible(id, user);
  const [quotes] = await db.query('SELECT * FROM quotes WHERE board_id = ? ORDER BY id', [id]);
  const [images] = await db.query('SELECT * FROM board_images WHERE board_id = ? ORDER BY display_order, id', [id]);
  const [sounds] = await db.query('SELECT * FROM soundtracks WHERE board_id = ? ORDER BY id', [id]);
  const n = await counts([id], user && user.id);
  return {
    id: b.id, title: b.title, description: b.description, pinterestUrl: b.pinterest_url, visibility: b.visibility,
    commentsEnabled: !!b.comments_enabled, createdAt: b.created_at,
    isOwner: !!user && user.id === b.owner_id,
    owner: { username: b.username, avatarPath: b.avatar_path },
    book: { id: b.book_id, title: b.book_title, author: b.author_name, coverUrl: b.cover_url },
    reading: { status: b.status, rating: b.rating, review: b.review, startDate: displayDate(b.start_date, b.start_precision), finishDate: displayDate(b.finish_date, b.finish_precision) },
    quotes: quotes.map(mapQuote), images: images.map(mapImage), soundtracks: sounds.map(mapSound),
    likeCount: n.likes.get(id) || 0, commentCount: n.comments.get(id) || 0, likedByMe: n.liked.has(id),
  };
}

async function createBoard(userId, userBookId, { title, description, pinterestUrl, visibility, commentsEnabled }) {
  const [rows] = await db.query('SELECT ub.user_id, b.title FROM user_books ub JOIN books b ON b.id = ub.book_id WHERE ub.id = ?', [userBookId]);
  if (!rows.length) throw new HttpError(404, 'Library entry not found');
  if (rows[0].user_id !== userId) throw new HttpError(403, 'This library entry belongs to another reader');
  const [dup] = await db.query('SELECT id FROM boards WHERE user_book_id = ?', [userBookId]);
  if (dup.length) throw new HttpError(409, 'A board already exists for this book', [{ field: 'boardId', message: String(dup[0].id) }]);
  const [res] = await db.query(
    'INSERT INTO boards (user_book_id, title, description, pinterest_url, visibility, comments_enabled) VALUES (?, ?, ?, ?, ?, ?)',
    [userBookId, title || `${rows[0].title}: my board`, description ?? null, pinterestUrl ?? null, visibility || 'private', commentsEnabled ?? true]);
  return getBoard(res.insertId, { id: userId });
}

async function updateBoard(id, user, value) {
  const b = await loadOwned(id, user);
  const m = { title: 'title', description: 'description', pinterestUrl: 'pinterest_url', visibility: 'visibility', commentsEnabled: 'comments_enabled' };
  const sets = []; const params = [];
  for (const [k, col] of Object.entries(m)) if (value[k] !== undefined) { sets.push(`${col} = ?`); params.push(value[k]); }
  await db.query(`UPDATE boards SET ${sets.join(', ')} WHERE id = ?`, [...params, b.id]);
  return getBoard(id, user);
}

async function deleteBoard(id, user) {
  const b = await loadBoard(id);
  if (user.id !== b.owner_id && user.role !== 'admin') throw new HttpError(b.visibility === 'public' ? 403 : 404, b.visibility === 'public' ? 'This board belongs to another reader' : 'Board not found');
  const [imgs] = await db.query('SELECT file_path FROM board_images WHERE board_id = ?', [id]);
  await db.query('DELETE FROM boards WHERE id = ?', [id]);
  imgs.forEach((i) => removeUploadedFile(i.file_path));
}

// ---------- quotes ----------
async function addQuote(boardId, user, v) {
  await loadOwned(boardId, user);
  const [res] = await db.query('INSERT INTO quotes (board_id, quote_text, page_number, personal_note, style) VALUES (?, ?, ?, ?, ?)',
    [boardId, v.quoteText, v.pageNumber ?? null, v.personalNote ?? null, v.style || 'parchment']);
  const [r] = await db.query('SELECT * FROM quotes WHERE id = ?', [res.insertId]);
  return mapQuote(r[0]);
}
async function loadOwnedChild(table, id, user, label) {
  const [rows] = await db.query(`SELECT t.*, ub.user_id AS owner_id, bd.visibility FROM ${table} t JOIN boards bd ON bd.id = t.board_id JOIN user_books ub ON ub.id = bd.user_book_id WHERE t.id = ?`, [id]);
  if (!rows.length) throw new HttpError(404, `${label} not found`);
  if (rows[0].owner_id !== user.id) throw new HttpError(rows[0].visibility === 'public' ? 403 : 404, rows[0].visibility === 'public' ? `This ${label.toLowerCase()} belongs to another reader` : `${label} not found`);
  return rows[0];
}
async function updateQuote(id, user, v) {
  await loadOwnedChild('quotes', id, user, 'Quote');
  const m = { quoteText: 'quote_text', pageNumber: 'page_number', personalNote: 'personal_note', style: 'style' };
  const sets = []; const params = [];
  for (const [k, col] of Object.entries(m)) if (v[k] !== undefined) { sets.push(`${col} = ?`); params.push(v[k]); }
  await db.query(`UPDATE quotes SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
  const [r] = await db.query('SELECT * FROM quotes WHERE id = ?', [id]);
  return mapQuote(r[0]);
}
async function deleteQuote(id, user) { await loadOwnedChild('quotes', id, user, 'Quote'); await db.query('DELETE FROM quotes WHERE id = ?', [id]); }

// ---------- soundtracks ----------
async function addSoundtrack(boardId, user, v) {
  await loadOwned(boardId, user);
  const [res] = await db.query('INSERT INTO soundtracks (board_id, spotify_url, title, description, media_type) VALUES (?, ?, ?, ?, ?)',
    [boardId, v.spotifyUrl, v.title ?? null, v.description ?? null, v.mediaType]);
  const [r] = await db.query('SELECT * FROM soundtracks WHERE id = ?', [res.insertId]);
  return mapSound(r[0]);
}
async function updateSoundtrack(id, user, v) {
  await loadOwnedChild('soundtracks', id, user, 'Soundtrack');
  const m = { spotifyUrl: 'spotify_url', mediaType: 'media_type', title: 'title', description: 'description' };
  const sets = []; const params = [];
  for (const [k, col] of Object.entries(m)) if (v[k] !== undefined) { sets.push(`${col} = ?`); params.push(v[k]); }
  await db.query(`UPDATE soundtracks SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
  const [r] = await db.query('SELECT * FROM soundtracks WHERE id = ?', [id]);
  return mapSound(r[0]);
}
async function deleteSoundtrack(id, user) { await loadOwnedChild('soundtracks', id, user, 'Soundtrack'); await db.query('DELETE FROM soundtracks WHERE id = ?', [id]); }

// ---------- images (max 6 per board) ----------
// Called BEFORE the file is written: owner check + quota, so a refused upload never touches the disk.
async function assertCanAddImage(boardId, user) {
  await loadOwned(boardId, user);
  const [c] = await db.query('SELECT COUNT(*) c FROM board_images WHERE board_id = ?', [boardId]);
  if (c[0].c >= MAX_IMAGES) throw new HttpError(400, `A board can hold at most ${MAX_IMAGES} images`);
}
async function addImage(boardId, user, file, { altText, caption }) {
  try {
    await assertCanAddImage(boardId, user);
  } catch (e) { fs.unlink(file.path, () => {}); throw e; }
  const [o] = await db.query('SELECT COALESCE(MAX(display_order), 0) + 1 AS n FROM board_images WHERE board_id = ?', [boardId]);
  const [res] = await db.query('INSERT INTO board_images (board_id, user_id, file_path, original_name, alt_text, caption, display_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [boardId, user.id, `/uploads/${file.filename}`, (file.originalname || '').slice(0, 255), (altText || '').slice(0, 200) || null, (caption || '').slice(0, 200) || null, o[0].n]);
  const [r] = await db.query('SELECT * FROM board_images WHERE id = ?', [res.insertId]);
  return mapImage(r[0]);
}
async function updateImage(id, user, { altText, caption }) {
  await loadOwnedChild('board_images', id, user, 'Image');
  if (altText !== undefined) await db.query('UPDATE board_images SET alt_text = ? WHERE id = ?', [altText ? String(altText).slice(0, 200) : null, id]);
  if (caption !== undefined) await db.query('UPDATE board_images SET caption = ? WHERE id = ?', [caption ? String(caption).slice(0, 200) : null, id]);
  const [r] = await db.query('SELECT * FROM board_images WHERE id = ?', [id]);
  return mapImage(r[0]);
}
async function deleteImage(id, user) {
  const img = await loadOwnedChild('board_images', id, user, 'Image');
  await db.query('DELETE FROM board_images WHERE id = ?', [id]);
  removeUploadedFile(img.file_path); // the file AND the row disappear
}

// ---------- comments ----------
async function listComments(boardId, user) {
  const board = await loadVisible(boardId, user);
  const [rows] = await db.query('SELECT c.id, c.user_id, c.body, c.created_at, u.username, u.avatar_path FROM board_comments c JOIN users u ON u.id = c.user_id WHERE c.board_id = ? ORDER BY c.id DESC', [boardId]);
  // the author, the board owner and an admin can delete a comment
  const canDelete = (r) => !!user && (user.id === r.user_id || user.id === board.owner_id || user.role === 'admin');
  return rows.map((r) => ({ id: r.id, body: r.body, createdAt: r.created_at, user: { username: r.username, avatarPath: r.avatar_path }, canDelete: canDelete(r) }));
}
async function addComment(boardId, user, body) {
  const b = await loadVisible(boardId, user);
  if (!b.comments_enabled) throw new HttpError(403, 'The owner turned comments off for this board');
  const [res] = await db.query('INSERT INTO board_comments (board_id, user_id, body) VALUES (?, ?, ?)', [boardId, user.id, body]);
  return { id: res.insertId, body, createdAt: new Date().toISOString(), user: { username: user.username, avatarPath: null }, canDelete: true };
}
async function deleteComment(id, user) {
  const [rows] = await db.query('SELECT c.user_id, ub.user_id AS owner_id FROM board_comments c JOIN boards bd ON bd.id = c.board_id JOIN user_books ub ON ub.id = bd.user_book_id WHERE c.id = ?', [id]);
  if (!rows.length) throw new HttpError(404, 'Comment not found');
  // the author, the board owner and an admin can delete a comment
  if (![rows[0].user_id, rows[0].owner_id].includes(user.id) && user.role !== 'admin') throw new HttpError(403, 'You cannot delete this comment');
  await db.query('DELETE FROM board_comments WHERE id = ?', [id]);
}

// ---------- likes ----------
async function setLike(boardId, user, liked) {
  await loadVisible(boardId, user);
  if (liked) await db.query('INSERT IGNORE INTO board_likes (user_id, board_id) VALUES (?, ?)', [user.id, boardId]);
  else await db.query('DELETE FROM board_likes WHERE user_id = ? AND board_id = ?', [user.id, boardId]);
  const [c] = await db.query('SELECT COUNT(*) c FROM board_likes WHERE board_id = ?', [boardId]);
  return { liked, likeCount: Number(c[0].c) };
}

// ---------- lists of PUBLIC boards (community, book page, profile) ----------
async function listPublicBoards(user, { sort = 'newest', bookId, username, q, page = 1, limit = 12 }) {
  const where = ["bd.visibility = 'public'"]; const params = [];
  if (q) { const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`; where.push('(b.title LIKE ? OR a.name LIKE ? OR bd.title LIKE ? OR u.username LIKE ?)'); params.push(like, like, like, like); }
  if (bookId) { where.push('ub.book_id = ?'); params.push(bookId); }
  if (username) { where.push('u.username = ?'); params.push(username); }
  const base = `FROM boards bd JOIN user_books ub ON ub.id = bd.user_book_id JOIN books b ON b.id = ub.book_id JOIN authors a ON a.id = b.author_id JOIN users u ON u.id = ub.user_id
    LEFT JOIN (SELECT board_id, COUNT(*) AS likes FROM board_likes GROUP BY board_id) lk ON lk.board_id = bd.id WHERE ${where.join(' AND ')}`;
  const [[total]] = await db.query(`SELECT COUNT(*) AS n ${base}`, params);
  const order = sort === 'liked' ? 'COALESCE(lk.likes, 0) DESC, bd.id DESC' : 'bd.id DESC';
  const [rows] = await db.query(
    `SELECT bd.id, bd.title, bd.description, bd.created_at, b.id AS book_id, b.title AS book_title, b.cover_url, a.name AS author_name, u.username, u.avatar_path,
       COALESCE(lk.likes, 0) AS likes,
       (SELECT file_path FROM board_images WHERE board_id = bd.id ORDER BY display_order, id LIMIT 1) AS first_image,
       (SELECT COUNT(*) FROM quotes WHERE board_id = bd.id) AS quote_count
     ${base} ORDER BY ${order} LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]);
  const n = await counts(rows.map((r) => r.id), user && user.id);
  return {
    data: rows.map((r) => ({
      id: r.id, title: r.title, description: r.description, createdAt: r.created_at, firstImage: r.first_image, quoteCount: Number(r.quote_count),
      book: { id: r.book_id, title: r.book_title, author: r.author_name, coverUrl: r.cover_url },
      owner: { username: r.username, avatarPath: r.avatar_path },
      likeCount: Number(r.likes), commentCount: n.comments.get(r.id) || 0, likedByMe: n.liked.has(r.id),
    })),
    page, limit, total: Number(total.n), totalPages: Math.max(1, Math.ceil(Number(total.n) / limit)),
  };
}

// ---------- board lifecycle (driven by the shelf of the library entry) ----------
// Rule: a book on "reading" or "read" HAS a board; a book on "tbr" or outside the library has none.
async function ensureBoard(userBookId) {
  const [have] = await db.query('SELECT id FROM boards WHERE user_book_id = ?', [userBookId]);
  if (have.length) return have[0].id;
  const [res] = await db.query(
    `INSERT INTO boards (user_book_id, title, visibility, comments_enabled)
     SELECT ub.id, b.title, 'private', TRUE FROM user_books ub JOIN books b ON b.id = ub.book_id WHERE ub.id = ?`, [userBookId]);
  return res.insertId;
}

// Deletes the board of a library entry AND the image files of that board (rows go away by ON DELETE CASCADE).
async function deleteBoardOfEntry(userBookId) {
  const [rows] = await db.query('SELECT id FROM boards WHERE user_book_id = ?', [userBookId]);
  if (!rows.length) return false;
  const [imgs] = await db.query('SELECT file_path FROM board_images WHERE board_id = ?', [rows[0].id]);
  await db.query('DELETE FROM boards WHERE id = ?', [rows[0].id]);
  imgs.forEach((i) => removeUploadedFile(i.file_path));
  return true;
}

// Run at start-up: books already on "reading" / "read" before boards existed get their (private, empty) board.
async function backfillBoards() {
  const [res] = await db.query(
    `INSERT INTO boards (user_book_id, title, visibility, comments_enabled)
     SELECT ub.id, b.title, 'private', TRUE FROM user_books ub JOIN books b ON b.id = ub.book_id
     WHERE ub.status IN ('reading', 'read') AND NOT EXISTS (SELECT 1 FROM boards bd WHERE bd.user_book_id = ub.id)`);
  return res.affectedRows;
}

module.exports = { ensureBoard, deleteBoardOfEntry, backfillBoards, getBoard, createBoard, updateBoard, deleteBoard, addQuote, updateQuote, deleteQuote, addSoundtrack, updateSoundtrack, deleteSoundtrack,
  assertCanAddImage, addImage, updateImage, deleteImage, listComments, addComment, deleteComment, setLike, listPublicBoards };
