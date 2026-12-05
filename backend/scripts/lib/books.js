// Shared logic: reads the two CSV files and returns the list of books that go into the database.
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

const DATA = path.join(__dirname, '..', '..', 'data');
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

// "['a', \"b's\"]" (a Python list written as text) -> JS array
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
const cleanTitle = (s) => cleanText(s, 250).replace(/\s*\([^()]*#\d+[^()]*\)\s*$/, '').trim();
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const coverKey = (b) => norm(b.title) + '|' + norm(b.author);

function isbn13Of(v) {
  const n = Math.round(Number(v));
  const s = String(n);
  return Number.isFinite(n) && s.length === 13 ? s : null;
}

function loadBooks() {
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
    datasetImage: r.image_url && !/nophoto/.test(r.image_url) ? r.image_url : null,
    trending: false,
  }));

  const candidates = all
    .filter((b) => b.lang.startsWith('en') && b.description.length > 80 && b.isbn13 && b.title && !/box(ed)?\s?set|collection/i.test(b.title))
    .sort((a, b) => b.ratingsCount - a.ratingsCount);

  const selected = [];
  const seen = new Set();
  for (const b of candidates) {
    if (selected.length >= MAX_BOOKS) break;
    if (seen.has(norm(b.title))) continue;
    seen.add(norm(b.title));
    selected.push(b);
  }

  // hand-picked trending titles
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
      genres: t.genres.split(';').map((g) => g.trim()).filter(Boolean), datasetImage: null, trending: true,
    });
    trendingNew++;
  }
  return { selected, trendingNew, trendingExisting };
}

module.exports = { loadBooks, norm, coverKey, DATA };
