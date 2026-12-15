// Reports: a reader flags something that breaks the rules (a board, a picture, a comment, a collection).
// An administrator reads the reports, then either removes the content or dismisses the report.
// Every report keeps a "snapshot" of the content, so the admin can still read it after it was removed.
const db = require('../db');
const HttpError = require('../utils/httpError');
const { removeUploadedFile } = require('./userService');
const boards = require('./boardService');
const bookComments = require('./bookCommentService');
const collections = require('./collectionService');
const { CATEGORIES } = require('../validators/report');

const DAILY_LIMIT = 20; // a reader cannot send more than 20 reports a day

// ---------- how to find, describe and remove each kind of content ----------
// find(id) -> { ownerId, ownerName, public, snapshot, link } or null when it does not exist (any more)
const TARGETS = {
  board: {
    async find(id) {
      const [r] = await db.query(
        `SELECT bd.id, bd.title, bd.description, bd.visibility, ub.user_id AS owner_id, u.username, b.title AS book_title
         FROM boards bd JOIN user_books ub ON ub.id = bd.user_book_id JOIN users u ON u.id = ub.user_id JOIN books b ON b.id = ub.book_id WHERE bd.id = ?`, [id]);
      if (!r.length) return null;
      const x = r[0];
      return { ownerId: x.owner_id, ownerName: x.username, public: x.visibility === 'public', link: `/boards/${x.id}`,
        snapshot: { title: x.title, description: x.description, bookTitle: x.book_title } };
    },
    remove: (id, admin) => boards.deleteBoard(id, admin),
  },
  image: {
    async find(id) {
      const [r] = await db.query(
        `SELECT i.id, i.file_path, i.caption, i.alt_text, i.board_id, i.user_id, u.username, bd.title AS board_title, bd.visibility
         FROM board_images i JOIN boards bd ON bd.id = i.board_id JOIN users u ON u.id = i.user_id WHERE i.id = ?`, [id]);
      if (!r.length) return null;
      const x = r[0];
      return { ownerId: x.user_id, ownerName: x.username, public: x.visibility === 'public', link: `/boards/${x.board_id}`,
        snapshot: { filePath: x.file_path, caption: x.caption, altText: x.alt_text, boardTitle: x.board_title } };
    },
    async remove(id) {
      const [r] = await db.query('SELECT file_path FROM board_images WHERE id = ?', [id]);
      if (!r.length) throw new HttpError(404, 'Image not found');
      await db.query('DELETE FROM board_images WHERE id = ?', [id]);
      removeUploadedFile(r[0].file_path);
    },
  },
  board_comment: {
    async find(id) {
      const [r] = await db.query(
        `SELECT c.id, c.body, c.board_id, c.user_id, u.username, bd.title AS board_title, bd.visibility
         FROM board_comments c JOIN boards bd ON bd.id = c.board_id JOIN users u ON u.id = c.user_id WHERE c.id = ?`, [id]);
      if (!r.length) return null;
      const x = r[0];
      return { ownerId: x.user_id, ownerName: x.username, public: x.visibility === 'public', link: `/boards/${x.board_id}`,
        snapshot: { body: x.body, boardTitle: x.board_title } };
    },
    remove: (id, admin) => boards.deleteComment(id, admin),
  },
  book_comment: {
    async find(id) {
      const [r] = await db.query(
        `SELECT c.id, c.body, c.book_id, c.user_id, u.username, b.title AS book_title
         FROM book_comments c JOIN books b ON b.id = c.book_id JOIN users u ON u.id = c.user_id WHERE c.id = ?`, [id]);
      if (!r.length) return null;
      const x = r[0];
      return { ownerId: x.user_id, ownerName: x.username, public: true, link: `/books/${x.book_id}`, bookId: x.book_id,
        snapshot: { body: x.body, bookTitle: x.book_title } };
    },
    async remove(id, admin) {
      const t = await TARGETS.book_comment.find(id);
      if (!t) throw new HttpError(404, 'Comment not found');
      return bookComments.remove(t.bookId, id, admin);
    },
  },
  collection: {
    async find(id) {
      const [r] = await db.query('SELECT c.id, c.title, c.description, c.cover_url, c.visibility, c.user_id, u.username FROM collections c JOIN users u ON u.id = c.user_id WHERE c.id = ?', [id]);
      if (!r.length) return null;
      const x = r[0];
      return { ownerId: x.user_id, ownerName: x.username, public: x.visibility === 'public', link: `/collections/${x.id}`,
        snapshot: { title: x.title, description: x.description, coverUrl: x.cover_url } };
    },
    remove: (id, admin) => collections.deleteCollection(id, admin),
  },
};

// ---------- a reader sends a report ----------
async function createReport(reporter, { targetType, targetId, category, details }) {
  const target = await TARGETS[targetType].find(targetId);
  // a private or missing content looks the same to the reporter: it cannot be reported
  if (!target || !target.public) throw new HttpError(404, 'This content does not exist any more');
  if (target.ownerId === reporter.id) throw new HttpError(400, 'You cannot report your own content');

  const [dup] = await db.query("SELECT id FROM reports WHERE reporter_id = ? AND target_type = ? AND target_id = ? AND status = 'open'", [reporter.id, targetType, targetId]);
  if (dup.length) throw new HttpError(409, 'You already reported this. A moderator will look at it soon.');
  const [[today]] = await db.query('SELECT COUNT(*) AS n FROM reports WHERE reporter_id = ? AND created_at > (NOW() - INTERVAL 1 DAY)', [reporter.id]);
  if (Number(today.n) >= DAILY_LIMIT) throw new HttpError(429, 'You sent many reports today. Please try again tomorrow.');

  const [res] = await db.query(
    'INSERT INTO reports (reporter_id, target_type, target_id, target_user_id, category, reason, snapshot) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [reporter.id, targetType, targetId, target.ownerId, category, details || '', JSON.stringify(target.snapshot)]);
  return { id: res.insertId, status: 'open' };
}

// ---------- the administrator reads the reports ----------
async function mapRow(r) {
  const target = await TARGETS[r.target_type].find(r.target_id);
  let snapshot = null;
  try { snapshot = r.snapshot ? JSON.parse(r.snapshot) : null; } catch { snapshot = null; }
  const [[same]] = await db.query("SELECT COUNT(*) AS n FROM reports WHERE target_type = ? AND target_id = ? AND status = 'open' AND id <> ?", [r.target_type, r.target_id, r.id]);
  return {
    id: r.id,
    status: r.status,
    category: r.category,
    categoryLabel: CATEGORIES[r.category] || r.category,
    details: r.reason || null,
    targetType: r.target_type,
    targetId: r.target_id,
    targetExists: !!target,
    link: target ? target.link : null,
    snapshot: target ? { ...snapshot, ...target.snapshot } : snapshot, // what it says now (or, if it is gone, what it said)
    reporter: { username: r.reporter_name },
    targetUser: r.target_name ? { username: r.target_name } : null,
    otherOpenReports: Number(same.n),
    createdAt: r.created_at,
    resolvedAt: r.resolved_at,
    resolvedBy: r.resolver_name || null,
    actionTaken: r.action_taken,
    adminNote: r.admin_note,
  };
}

const SELECT = `SELECT r.*, ru.username AS reporter_name, tu.username AS target_name, au.username AS resolver_name
  FROM reports r JOIN users ru ON ru.id = r.reporter_id LEFT JOIN users tu ON tu.id = r.target_user_id LEFT JOIN users au ON au.id = r.resolved_by`;

async function listReports({ status = 'open', type, category, page = 1, limit = 10 }) {
  const where = []; const params = [];
  if (status !== 'all') { where.push('r.status = ?'); params.push(status); }
  if (type) { where.push('r.target_type = ?'); params.push(type); }
  if (category) { where.push('r.category = ?'); params.push(category); }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM reports r ${clause}`, params);
  const [rows] = await db.query(`${SELECT} ${clause} ORDER BY (r.status = 'open') DESC, r.created_at DESC, r.id DESC LIMIT ? OFFSET ?`, [...params, limit, (page - 1) * limit]);
  const data = await Promise.all(rows.map(mapRow));
  return { data, page, limit, total: Number(total), totalPages: Math.max(1, Math.ceil(Number(total) / limit)) };
}

async function getReport(id) {
  const [rows] = await db.query(`${SELECT} WHERE r.id = ?`, [id]);
  if (!rows.length) throw new HttpError(404, 'Report not found');
  return mapRow(rows[0]);
}

// ---------- the administrator decides ----------
async function resolveReport(admin, id, { action, note }) {
  const [rows] = await db.query('SELECT * FROM reports WHERE id = ?', [id]);
  if (!rows.length) throw new HttpError(404, 'Report not found');
  const r = rows[0];
  if (r.status !== 'open') throw new HttpError(409, 'This report was already handled');

  if (action === 'remove_content') {
    try { await TARGETS[r.target_type].remove(r.target_id, admin); }
    catch (e) { if (!(e instanceof HttpError && e.status === 404)) throw e; } // already gone: fine
    // one decision closes every open report about the same content
    await db.query(
      "UPDATE reports SET status = 'resolved', action_taken = 'content_removed', resolved_by = ?, resolved_at = NOW(), admin_note = ? WHERE target_type = ? AND target_id = ? AND status = 'open'",
      [admin.id, note, r.target_type, r.target_id]);
  } else {
    await db.query("UPDATE reports SET status = 'dismissed', action_taken = 'none', resolved_by = ?, resolved_at = NOW(), admin_note = ? WHERE id = ?", [admin.id, note, id]);
  }
  return getReport(id);
}

// ---------- the dashboard numbers ----------
async function stats() {
  const [byStatus] = await db.query('SELECT status, COUNT(*) AS n FROM reports GROUP BY status');
  const count = (s) => Number((byStatus.find((x) => x.status === s) || {}).n || 0);
  const [[week]] = await db.query('SELECT COUNT(*) AS n FROM reports WHERE created_at > (NOW() - INTERVAL 7 DAY)');
  const [byCategory] = await db.query("SELECT category, COUNT(*) AS n FROM reports WHERE status = 'open' GROUP BY category ORDER BY n DESC");
  const [byType] = await db.query("SELECT target_type, COUNT(*) AS n FROM reports WHERE status = 'open' GROUP BY target_type ORDER BY n DESC");
  const one = async (sql) => Number((await db.query(sql))[0][0].n);
  return {
    reports: { open: count('open'), resolved: count('resolved'), dismissed: count('dismissed'), lastWeek: Number(week.n) },
    openByCategory: byCategory.map((x) => ({ category: x.category, label: CATEGORIES[x.category] || x.category, count: Number(x.n) })),
    openByType: byType.map((x) => ({ type: x.target_type, count: Number(x.n) })),
    platform: {
      readers: await one("SELECT COUNT(*) AS n FROM users WHERE role = 'reader'"),
      books: await one('SELECT COUNT(*) AS n FROM books'),
      publicBoards: await one("SELECT COUNT(*) AS n FROM boards WHERE visibility = 'public'"),
      publicCollections: await one("SELECT COUNT(*) AS n FROM collections WHERE visibility = 'public'"),
      comments: (await one('SELECT COUNT(*) AS n FROM book_comments')) + (await one('SELECT COUNT(*) AS n FROM board_comments')),
    },
  };
}

module.exports = { createReport, listReports, getReport, resolveReport, stats };
