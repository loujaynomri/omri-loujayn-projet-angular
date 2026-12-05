// Generates database/init/02-seed.sql (authors, genres, books, book_genres)
// from backend/data/books_enriched.csv (Goodbooks-10k extended) + backend/data/trendy_books.csv (hand-picked trending titles).
// Run:  cd backend && npm install && npm run seed:generate
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

const DATA = path.join(__dirname, '..', 'data');
const OUT = path.join(__dirname, '..', '..', 'database', 'init', '02-seed.sql');
const MAX_BOOKS = Number(process.env.SEED_BOOKS || 450);

// Goodreads genre tags we keep, with a nice display name
const GENRE_NAMES = {
  fiction: 'Fiction', fantasy: 'Fantasy', romance: 'Romance', contemporary: 'Contemporary',
  'young-adult': 'Young Adult', mystery: 'Mystery', classics: 'Classics', thriller: 'Thriller',
  'historical-fiction': 'Historical Fiction', nonfiction: 'Non-fiction', crime: 'Crime',
  suspense: 'Suspense', 'science-fiction': 'Science Fiction', paranormal: 'Paranormal',
  horror: 'Horror', history: 'History', biography: 'Biography', memoir: 'Memoir',
  philosophy: 'Philosophy', psychology: 'Psychology', 'graphic-novels': 'Graphic Novels',
  poetry: 'Poetry', 'self-help': 'Self-help', 'chick-lit': 'Chick Lit', science: 'Science',
};

// "['a', \"b's\"]" (Python list as text) -> JS array
function parsePyList(s) {
  if (!s) return [];
  const out = [];
  const re = /'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g;
  let m;
  while ((m = re.exec(s))) out.push((m[1] ?? m[2]).replace(/\\'/g, "'"));
  return out;
}

function cleanText(s, max = 1200) {
  if (!s) return '';
  let t = String(s)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (t.length > max) t = t.slice(0, max).replace(/\s+\S*$/, '') + '...';
  return t;
}

// "The Hunger Games (The Hunger Games, #1)" -> "The Hunger Games"
function cleanTitle(s) {
  return cleanText(s, 250).replace(/\s*\([^()]*#\d+[^()]*\)\s*$/, '').trim();
}

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const esc = (v) => (v === null || v === undefined || v === '' ? 'NULL' : "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "''") + "'");
const num = (v) => (v === null || v === undefined || Number.isNaN(v) ? 'NULL' : String(v));
const cover = (isbn) => (isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false` : null);

function isbn13Of(v) {
  const n = Math.round(Number(v));
  const s = String(n);
  return Number.isFinite(n) && s.length === 13 ? s : null;
}

// ---------- read dataset ----------
const raw = parse(fs.readFileSync(path.join(DATA, 'books_enriched.csv'), 'utf8'), { columns: true, skip_empty_lines: true, relax_quotes: true });
const all = raw.map((r) => ({
  title: cleanTitle(r.title),
  author: parsePyList(r.authors)[0] || parsePyList(r.authors_2)[0] || 'Unknown',
  description: cleanText(r.description),
  isbn13: isbn13Of(r.isbn13),
  year: r.original_publication_year ? Math.round(Number(r.original_publication_year)) : null,
  lang: (r.language_code || '').toLowerCase(),
  rating: Number(r.average_rating),
  ratingsCount: Number(r.work_ratings_count) || 0,
  genres: parsePyList(r.genres).map((g) => GENRE_NAMES[g]).filter(Boolean),
  trending: false,
}));

const candidates = all
  .filter((b) => b.lang.startsWith('en') && b.description.length > 80 && b.isbn13 && b.title && !/box(ed)? set|collection/i.test(b.title))
  .sort((a, b) => b.ratingsCount - a.ratingsCount);

const selected = [];
const seen = new Set();
const key = (b) => norm(b.title) + '|' + norm(b.author);
for (const b of candidates) {
  if (selected.length >= MAX_BOOKS) break;
  if (seen.has(norm(b.title))) continue;
  seen.add(norm(b.title));
  selected.push(b);
}

// ---------- trending list ----------
const trendy = parse(fs.readFileSync(path.join(DATA, 'trendy_books.csv'), 'utf8'), { columns: true, skip_empty_lines: true });
let trendingNew = 0, trendingExisting = 0;
for (const t of trendy) {
  const existing = selected.find((b) => norm(b.title) === norm(t.title));
  if (existing) { existing.trending = true; if (!existing.isbn13) existing.isbn13 = t.isbn13 || null; trendingExisting++; continue; }
  const fromDataset = all.find((b) => norm(b.title) === norm(t.title) && b.description.length > 80);
  if (fromDataset) { fromDataset.trending = true; if (!fromDataset.isbn13) fromDataset.isbn13 = t.isbn13 || null; selected.push(fromDataset); seen.add(norm(fromDataset.title)); trendingExisting++; continue; }
  selected.push({
    title: t.title, author: t.author, description: cleanText(t.description), isbn13: t.isbn13 || null,
    year: t.year ? Number(t.year) : null, lang: 'eng', rating: null, ratingsCount: 0,
    genres: t.genres.split(';').map((g) => g.trim()).filter(Boolean), trending: true,
  });
  trendingNew++;
}

// ---------- assign ids ----------
const authors = new Map(); // name -> id
const genres = new Map();
const bookRows = [];
const bookGenres = [];
selected.forEach((b, i) => {
  if (!authors.has(b.author)) authors.set(b.author, authors.size + 1);
  const id = i + 1;
  const gs = [...new Set(b.genres.length ? b.genres : ['Fiction'])].slice(0, 4);
  gs.forEach((g) => { if (!genres.has(g)) genres.set(g, genres.size + 1); bookGenres.push([id, genres.get(g)]); });
  bookRows.push(
    `(${id},${esc(b.title)},${authors.get(b.author)},${esc(b.description)},${esc(b.isbn13)},${num(b.year)},'English',${esc(cover(b.isbn13))},${b.trending ? 1 : 0},${b.rating ? b.rating.toFixed(2) : 'NULL'},${b.ratingsCount || 0})`
  );
});

const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
let sql = `-- AUTO-GENERATED by backend/scripts/generate-seed.js - do not edit by hand.
-- Source: Goodbooks-10k extended (https://github.com/malcolmosh/goodbooks-10k-extended) + a hand-picked trending list.
-- Covers: Open Library (https://openlibrary.org/dev/docs/api/covers) built from the ISBN; the frontend shows a placeholder when a cover is missing.
SET NAMES utf8mb4;
USE curio;

`;
for (const part of chunk([...authors.entries()], 100))
  sql += `INSERT INTO authors (id, name) VALUES\n${part.map(([n, id]) => `(${id},${esc(n)})`).join(',\n')};\n\n`;
sql += `INSERT INTO genres (id, name) VALUES\n${[...genres.entries()].map(([n, id]) => `(${id},${esc(n)})`).join(',\n')};\n\n`;
for (const part of chunk(bookRows, 40))
  sql += `INSERT INTO books (id, title, author_id, description, isbn, publication_year, language, cover_url, is_trending, dataset_rating, dataset_ratings_count) VALUES\n${part.join(',\n')};\n\n`;
for (const part of chunk(bookGenres, 300))
  sql += `INSERT INTO book_genres (book_id, genre_id) VALUES\n${part.map(([b, g]) => `(${b},${g})`).join(',')};\n\n`;

fs.writeFileSync(OUT, sql, 'utf8');
console.log(`Wrote ${OUT}`);
console.log(`Books: ${selected.length} | authors: ${authors.size} | genres: ${genres.size} | trending: ${trendingNew} new + ${trendingExisting} already in dataset`);
const count = {};
bookGenres.forEach(([, g]) => { const n = [...genres.entries()].find(([, id]) => id === g)[0]; count[n] = (count[n] || 0) + 1; });
console.log('Books per genre:', Object.entries(count).sort((a, b) => b[1] - a[1]).map(([n, c]) => `${n} ${c}`).join(', '));
