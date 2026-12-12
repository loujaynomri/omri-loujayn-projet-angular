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
  return done;
}

module.exports = { ensureSchema };
