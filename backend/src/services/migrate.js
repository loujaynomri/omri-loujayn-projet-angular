// Small start-up migrations. The SQL files in database/init only run the FIRST time the database volume is created,
// so changes made later are applied here, safely and only if they are missing (running this twice does nothing).
const db = require('../db');

async function columnsOf(table) {
  const [rows] = await db.query('SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?', [table]);
  return new Set(rows.map((r) => r.name));
}

async function ensureSchema() {
  const done = [];
  // 1) Partial dates: a reader may only remember the month and the year they started / finished a book
  const cols = await columnsOf('user_books');
  if (!cols.has('start_precision')) {
    await db.query("ALTER TABLE user_books ADD COLUMN start_precision ENUM('day','month') NOT NULL DEFAULT 'day' AFTER start_date");
    done.push('user_books.start_precision');
  }
  if (!cols.has('finish_precision')) {
    await db.query("ALTER TABLE user_books ADD COLUMN finish_precision ENUM('day','month') NOT NULL DEFAULT 'day' AFTER finish_date");
    done.push('user_books.finish_precision');
  }
  // 2) Comments under a book (readable by everybody, written by readers with an account)
  const [t] = await db.query("SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'book_comments'");
  if (!t.length) {
    await db.query(`CREATE TABLE book_comments (
      id         INT AUTO_INCREMENT PRIMARY KEY,
      book_id    INT NOT NULL,
      user_id    INT NOT NULL,
      body       VARCHAR(1000) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_book_comments_book (book_id)
    )`);
    done.push('book_comments');
  }
  // 3) Collections (themed lists of books) and their likes
  const tableExists = async (name) => (await db.query('SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?', [name]))[0].length > 0;
  if (!(await tableExists('collections'))) {
    await db.query(`CREATE TABLE collections (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      user_id     INT NOT NULL,
      title       VARCHAR(150) NOT NULL,
      description VARCHAR(500) NULL,
      cover_url   VARCHAR(500) NULL,
      visibility  ENUM('private','public') NOT NULL DEFAULT 'public',
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
    done.push('collections');
  }
  if (!(await tableExists('collection_books'))) {
    await db.query(`CREATE TABLE collection_books (
      collection_id INT NOT NULL,
      book_id       INT NOT NULL,
      display_order INT DEFAULT 0,
      PRIMARY KEY (collection_id, book_id),
      FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE,
      FOREIGN KEY (book_id)       REFERENCES books(id)       ON DELETE CASCADE
    )`);
    done.push('collection_books');
  }
  if (!(await tableExists('collection_likes'))) {
    await db.query(`CREATE TABLE collection_likes (
      user_id       INT NOT NULL,
      collection_id INT NOT NULL,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, collection_id),
      FOREIGN KEY (user_id)       REFERENCES users(id)       ON DELETE CASCADE,
      FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE
    )`);
    done.push('collection_likes');
  }
  // 4) The yearly reading challenge: one goal per reader per year
  if (!(await tableExists('reading_goals'))) {
    await db.query(`CREATE TABLE reading_goals (
      user_id    INT NOT NULL,
      year       SMALLINT NOT NULL,
      goal       SMALLINT UNSIGNED NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, year),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CHECK (goal BETWEEN 1 AND 1000)
    )`);
    done.push('reading_goals');
  }
  // 5) Reports. The first version of the table only knew boards ("board_id" + "reason" + open/closed).
  //    It becomes a general table: any kind of content, a reason category, a snapshot of the content, and the admin's decision.
  const TYPES = "ENUM('board','board_comment','book_comment','collection','image')";
  if (!(await tableExists('reports'))) {
    await db.query(`CREATE TABLE reports (
      id             INT AUTO_INCREMENT PRIMARY KEY,
      board_id       INT NULL,
      reporter_id    INT NOT NULL,
      target_type    ${TYPES} NOT NULL,
      target_id      INT NOT NULL,
      target_user_id INT NULL,
      category       VARCHAR(40) NOT NULL DEFAULT 'other',
      reason         VARCHAR(500) NOT NULL,
      status         ENUM('open','resolved','dismissed') NOT NULL DEFAULT 'open',
      snapshot       TEXT NULL,
      action_taken   VARCHAR(30) NULL,
      admin_note     VARCHAR(500) NULL,
      resolved_by    INT NULL,
      resolved_at    TIMESTAMP NULL,
      created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (reporter_id)    REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (resolved_by)    REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_reports_status (status, created_at),
      INDEX idx_reports_target (target_type, target_id)
    )`);
    done.push('reports');
  } else if (!(await columnsOf('reports')).has('target_type')) {
    // the old foreign key on board_id would delete a report together with its board: the history must stay
    const [fks] = await db.query(
      "SELECT CONSTRAINT_NAME AS name FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reports' AND COLUMN_NAME = 'board_id' AND REFERENCED_TABLE_NAME IS NOT NULL");
    for (const fk of fks) await db.query(`ALTER TABLE reports DROP FOREIGN KEY \`${fk.name}\``);
    await db.query("ALTER TABLE reports MODIFY board_id INT NULL, MODIFY reason VARCHAR(500) NOT NULL, MODIFY status ENUM('open','closed','resolved','dismissed') NOT NULL DEFAULT 'open'");
    await db.query("UPDATE reports SET status = 'resolved' WHERE status = 'closed'");
    await db.query("ALTER TABLE reports MODIFY status ENUM('open','resolved','dismissed') NOT NULL DEFAULT 'open'");
    await db.query(`ALTER TABLE reports
      ADD COLUMN target_type ${TYPES} NOT NULL DEFAULT 'board',
      ADD COLUMN target_id INT NOT NULL DEFAULT 0,
      ADD COLUMN target_user_id INT NULL,
      ADD COLUMN category VARCHAR(40) NOT NULL DEFAULT 'other',
      ADD COLUMN snapshot TEXT NULL,
      ADD COLUMN action_taken VARCHAR(30) NULL,
      ADD COLUMN admin_note VARCHAR(500) NULL,
      ADD COLUMN resolved_by INT NULL,
      ADD COLUMN resolved_at TIMESTAMP NULL,
      ADD FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE SET NULL,
      ADD FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL,
      ADD INDEX idx_reports_status (status, created_at),
      ADD INDEX idx_reports_target (target_type, target_id)`);
    await db.query('UPDATE reports SET target_id = board_id WHERE board_id IS NOT NULL AND target_id = 0');
    done.push('reports (upgraded)');
  }
  return done;
}

module.exports = { ensureSchema };
