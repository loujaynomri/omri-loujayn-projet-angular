// Deleting a picture (or a board, a book, an account) already deletes its file. This sweep, run at start-up, also removes
// files that no row points to any more (for example pictures deleted by an older version of the app).
const fs = require('fs');
const path = require('path');
const db = require('../db');
const { UPLOAD_DIR } = require('../middleware/upload');

const ONE_HOUR = 60 * 60 * 1000;

async function sweepOrphanUploads() {
  // if one of the two queries fails we stop: never delete files when we are not sure what is in use
  const [imgs] = await db.query('SELECT file_path FROM board_images');
  const [avatars] = await db.query('SELECT avatar_path FROM users WHERE avatar_path IS NOT NULL');
  const [covers] = await db.query('SELECT cover_url FROM collections WHERE cover_url IS NOT NULL');
  const used = new Set([...imgs.map((i) => i.file_path), ...avatars.map((a) => a.avatar_path), ...covers.map((c) => c.cover_url)].map((p) => path.basename(p)));
  let removed = 0;
  for (const name of fs.readdirSync(UPLOAD_DIR)) {
    if (name.startsWith('.') || used.has(name)) continue;
    const full = path.join(UPLOAD_DIR, name);
    try {
      const st = fs.statSync(full);
      if (!st.isFile() || Date.now() - st.mtimeMs < ONE_HOUR) continue; // a fresh upload may not be saved in the database yet
      fs.unlinkSync(full);
      removed += 1;
    } catch (e) { console.error('Could not clean', full, e.message); }
  }
  return removed;
}

module.exports = { sweepOrphanUploads };
