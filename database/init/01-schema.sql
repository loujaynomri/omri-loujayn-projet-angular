-- =====================================================
-- CURIO DE LITERATURA - MySQL 8 schema
-- In Docker this file goes in /docker-entrypoint-initdb.d/
-- and runs automatically the first time the DB starts.
-- =====================================================
CREATE DATABASE IF NOT EXISTS curio CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE curio;

-- ---------- USERS ----------
CREATE TABLE users (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  username           VARCHAR(30)  NOT NULL UNIQUE,
  email              VARCHAR(120) NOT NULL UNIQUE,
  password_hash      VARCHAR(255) NOT NULL,
  avatar_path        VARCHAR(255) NULL,
  bio                VARCHAR(300) NULL,
  role               ENUM('reader','admin') NOT NULL DEFAULT 'reader',
  -- visibility of each shelf (pile) as a whole
  read_visibility    ENUM('private','public') NOT NULL DEFAULT 'public',
  tbr_visibility     ENUM('private','public') NOT NULL DEFAULT 'public',
  reading_visibility ENUM('private','public') NOT NULL DEFAULT 'public',
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------- CATALOGUE ----------
CREATE TABLE authors (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(150) NOT NULL UNIQUE,
  biography TEXT NULL
);

CREATE TABLE genres (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE books (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  title            VARCHAR(255) NOT NULL,
  author_id        INT NOT NULL,
  description      TEXT NULL,
  isbn             VARCHAR(20) NULL,
  publication_year SMALLINT NULL,
  language         VARCHAR(30) DEFAULT 'English',
  cover_url        VARCHAR(500) NULL,
  is_trending      BOOLEAN NOT NULL DEFAULT FALSE,     -- shown first on Discover
  dataset_rating   DECIMAL(3,2) NULL,                  -- average rating from the dataset (0-5)
  dataset_ratings_count INT NOT NULL DEFAULT 0,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (author_id) REFERENCES authors(id),
  INDEX idx_books_title (title),
  FULLTEXT INDEX ft_books (title, description)
);

CREATE TABLE book_genres (
  book_id  INT NOT NULL,
  genre_id INT NOT NULL,
  PRIMARY KEY (book_id, genre_id),
  FOREIGN KEY (book_id)  REFERENCES books(id)  ON DELETE CASCADE,
  FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE CASCADE
);

-- ---------- PERSONAL LIBRARY (Book vs UserBook) ----------
CREATE TABLE user_books (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  book_id     INT NOT NULL,
  status      ENUM('tbr','reading','read') NOT NULL DEFAULT 'tbr',
  rating      TINYINT NULL CHECK (rating BETWEEN 1 AND 5),
  review      TEXT NULL,
  date_added  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  start_date  DATE NULL,                               -- a month-only date is stored as the 1st (start) or last day (finish) of the month
  start_precision  ENUM('day','month') NOT NULL DEFAULT 'day',
  finish_date DATE NULL,
  finish_precision ENUM('day','month') NOT NULL DEFAULT 'day',
  UNIQUE KEY uq_user_book (user_id, book_id),          -- a book only once per library
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
  CHECK (finish_date IS NULL OR start_date IS NULL OR finish_date >= start_date)
);

-- ---------- BOOK BOARD (one per user per book) ----------
CREATE TABLE boards (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_book_id     INT NOT NULL UNIQUE,                -- UNIQUE = max one board per user per book
  title            VARCHAR(150) NOT NULL,
  description      VARCHAR(500) NULL,
  pinterest_url    VARCHAR(500) NULL,                  -- optional link to a public Pinterest board
  visibility       ENUM('private','public') NOT NULL DEFAULT 'private',
  comments_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_book_id) REFERENCES user_books(id) ON DELETE CASCADE
);

CREATE TABLE quotes (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  board_id    INT NOT NULL,
  quote_text  TEXT NOT NULL,
  page_number INT NULL,
  personal_note VARCHAR(500) NULL,
  style       VARCHAR(30) DEFAULT 'parchment',         -- card background theme
  FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
);

CREATE TABLE board_images (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  board_id      INT NOT NULL,
  user_id       INT NOT NULL,                          -- owner of the picture
  file_path     VARCHAR(255) NOT NULL,                 -- e.g. /uploads/ab12cd.jpg (file lives in Docker volume)
  original_name VARCHAR(255) NULL,
  alt_text      VARCHAR(200) NULL,
  caption       VARCHAR(200) NULL,
  display_order INT DEFAULT 0,
  FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE
);

CREATE TABLE soundtracks (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  board_id    INT NOT NULL,
  spotify_url VARCHAR(300) NOT NULL,
  title       VARCHAR(150) NULL,
  description VARCHAR(300) NULL,
  media_type  ENUM('track','album','playlist') NOT NULL DEFAULT 'track',
  FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
);

-- ---------- COLLECTIONS (many-to-many with books) ----------
CREATE TABLE collections (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NOT NULL,
  title            VARCHAR(150) NOT NULL,
  description      VARCHAR(500) NULL,
  cover_url        VARCHAR(500) NULL,
  visibility       ENUM('private','public') NOT NULL DEFAULT 'public',
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE collection_books (
  collection_id INT NOT NULL,
  book_id       INT NOT NULL,
  display_order INT DEFAULT 0,
  PRIMARY KEY (collection_id, book_id),
  FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE,
  FOREIGN KEY (book_id)       REFERENCES books(id)       ON DELETE CASCADE
);

-- ---------- COMMUNITY (separate tables = simpler than polymorphic) ----------
CREATE TABLE board_comments (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  board_id   INT NOT NULL,
  user_id    INT NOT NULL,
  body       VARCHAR(1000) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE
);

CREATE TABLE board_likes (
  user_id    INT NOT NULL,
  board_id   INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, board_id),                     -- one like per user per board
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
);

CREATE TABLE collection_likes (
  user_id       INT NOT NULL,
  collection_id INT NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, collection_id),
  FOREIGN KEY (user_id)       REFERENCES users(id)       ON DELETE CASCADE,
  FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE
);

-- comments under a book (everybody reads, readers with an account write)
CREATE TABLE book_comments (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  book_id    INT NOT NULL,
  user_id    INT NOT NULL,
  body       VARCHAR(1000) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_book_comments_book (book_id)
);

-- ---------- CHALLENGES ----------
CREATE TABLE challenges (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT NOT NULL,
  title        VARCHAR(150) NOT NULL,
  description  VARCHAR(300) NULL,
  target_count INT NOT NULL CHECK (target_count > 0),
  start_date   DATE NOT NULL,
  end_date     DATE NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CHECK (end_date >= start_date)
);
-- Progress = COUNT of user_books with status='read' and finish_date between start_date and end_date.
-- No extra table needed.

-- ---------- REPORTS (flag a board that breaks the rules) ----------
CREATE TABLE reports (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  board_id    INT NOT NULL,
  reporter_id INT NOT NULL,
  reason      VARCHAR(300) NOT NULL,
  status      ENUM('open','closed') NOT NULL DEFAULT 'open',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (board_id)    REFERENCES boards(id) ON DELETE CASCADE,
  FOREIGN KEY (reporter_id) REFERENCES users(id)  ON DELETE CASCADE
);

-- ---------- OPTIONAL (only if time): Book of the Month ----------
-- CREATE TABLE book_nominations (id, user_id, book_id, month, year);
-- CREATE TABLE book_votes (user_id, nomination_id, PRIMARY KEY(user_id, nomination_id));
