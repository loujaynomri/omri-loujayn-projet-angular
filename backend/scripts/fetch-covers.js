// Finds a cover for each book and saves the result in data/covers.json.
// Pass 1: Open Library search by title + author (strict)
// Pass 2: Open Library search with a simplified title (loose)
// Pass 3: Google Books search (no key needed for this small number of requests)
// Safe to stop and restart: books already done are skipped, failed requests are retried.
// Run:  cd backend && npm run fetch-covers      then:  npm run seed:generate
// Optional: set GOOGLE_BOOKS_KEY in your environment if Google answers "rate limited".
const fs = require('fs');
const path = require('path');
const { loadBooks, norm, coverKey, DATA } = require('./lib/books');

const OUT = path.join(DATA, 'covers.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HEADERS = { 'User-Agent': 'CurioDeLiteratura/1.0 (university project)' };
const GOOGLE_KEY = process.env.GOOGLE_BOOKS_KEY ? { key: process.env.GOOGLE_BOOKS_KEY } : {};

const simpleTitle = (t) => t.replace(/\s*[:(].*$/, '').replace(/\s+-\s+.*$/, '').trim();
const lastName = (a) => norm(a).split(' ').filter(Boolean).pop() || '';
const titleMatch = (found, wanted) => {
  const f = norm(found || '');
  return f === wanted || f.startsWith(wanted) || wanted.startsWith(f);
};
const authorMatch = (names, author) => !names || !names.length || names.some((n) => norm(n).includes(lastName(author)));

async function getJson(url, headers) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers, redirect: 'follow' });
    if (res.status === 429 || res.status >= 500) { await sleep(1500 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }
  throw new Error('rate limited');
}

// Pass 1
async function strict(book) {
  const url = 'https://openlibrary.org/search.json?' + new URLSearchParams({ title: book.title, author: book.author, limit: '5', fields: 'title,author_name,cover_i' });
  const { docs = [] } = await getJson(url, HEADERS);
  const w = norm(book.title);
  const hit = docs.find((d) => d.cover_i && titleMatch(d.title, w));
  return hit ? `https://covers.openlibrary.org/b/id/${hit.cover_i}-L.jpg` : null;
}

// Pass 2
async function loose(book) {
  const t = simpleTitle(book.title);
  const url = 'https://openlibrary.org/search.json?' + new URLSearchParams({ q: `${t} ${lastName(book.author)}`, limit: '8', fields: 'title,author_name,cover_i' });
  const { docs = [] } = await getJson(url, HEADERS);
  const w = norm(t);
  const hit = docs.find((d) => d.cover_i && titleMatch(d.title, w) && authorMatch(d.author_name, book.author));
  return hit ? `https://covers.openlibrary.org/b/id/${hit.cover_i}-L.jpg` : null;
}

// Pass 3
async function google(book) {
  const t = simpleTitle(book.title);
  const url = 'https://www.googleapis.com/books/v1/volumes?' + new URLSearchParams({
    q: `intitle:${t} inauthor:${lastName(book.author)}`, maxResults: '5', printType: 'books',
    fields: 'items(volumeInfo(title,authors,imageLinks))', ...GOOGLE_KEY,
  });
  const { items = [] } = await getJson(url, {});
  const w = norm(t);
  const hit = items.find((i) => i.volumeInfo && i.volumeInfo.imageLinks && i.volumeInfo.imageLinks.thumbnail
    && titleMatch(i.volumeInfo.title, w) && authorMatch(i.volumeInfo.authors, book.author));
  return hit ? hit.volumeInfo.imageLinks.thumbnail.replace('http://', 'https://').replace('&edge=curl', '') : null;
}

(async () => {
  const { selected } = loadBooks();
  const covers = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  // covers[key]: a URL = found | null = strict pass found nothing (second chance below) | false = all passes done, nothing found
  let processed = 0, failed = 0;
  const save = () => fs.writeFileSync(OUT, JSON.stringify(covers, null, 1));

  for (const b of selected) {
    const key = coverKey(b);
    if (covers[key] || covers[key] === false) continue;       // already final
    let url = covers[key];                                    // undefined (new) or null (needs 2nd chance)
    let errored = false;
    const attempt = async (fn) => {
      try { return await fn(b); } catch (e) { errored = true; return null; }
    };
    if (url === undefined) { url = await attempt(strict); await sleep(350); }
    if (!url) { url = await attempt(loose); await sleep(350); }
    if (!url) { url = await attempt(google); await sleep(350); }
    if (url) covers[key] = url;
    else if (errored) failed++;                               // network problem: not saved as final, retried next run
    else covers[key] = false;
    processed++;
    if (processed % 25 === 0) { save(); console.log(`${processed} books processed...`); }
  }
  save();

  const found = selected.filter((b) => covers[coverKey(b)]).length;
  const missing = selected.filter((b) => !covers[coverKey(b)]);
  console.log(`\nDone. Covers found: ${found}/${selected.length} (${Math.round((100 * found) / selected.length)}%). Failed requests: ${failed}.`);
  if (failed) console.log('Some requests failed (network or rate limit). Run the command again to retry only those.');
  if (missing.length) console.log(`Still without a cover (${missing.length}): ${missing.map((b) => b.title).join(' | ')}`);
  console.log('Next step: npm run seed:generate');
})();
