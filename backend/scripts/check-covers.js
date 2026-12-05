// Checks that book covers exist on Open Library, so you know how many books will show a real cover.
// Run:  cd backend && npm run check-covers
// 1) every trending book: does the ISBN exist, does the title match, is there a cover?
// 2) a sample of 30 books taken from database/init/02-seed.sql
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function coverOk(isbn) {
  try {
    const r = await fetch(`https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`, { method: 'HEAD', redirect: 'follow' });
    return r.ok;
  } catch { return false; }
}

async function titleOf(isbn) {
  try {
    const r = await fetch(`https://openlibrary.org/isbn/${isbn}.json`, { redirect: 'follow' });
    if (!r.ok) return null;
    return (await r.json()).title || null;
  } catch { return null; }
}

(async () => {
  const trendy = parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'trendy_books.csv'), 'utf8'), { columns: true, skip_empty_lines: true });
  console.log('--- Trending books (expected title vs title Open Library has for that ISBN) ---');
  let ok = 0;
  for (const t of trendy) {
    const [cover, found] = [await coverOk(t.isbn13), await titleOf(t.isbn13)];
    if (cover) ok++;
    const flag = cover ? 'COVER OK ' : 'NO COVER ';
    console.log(`${flag}| ${t.title} | ${t.isbn13} | Open Library says: ${found || 'ISBN not found'}`);
    await sleep(250);
  }
  console.log(`Trending with a cover: ${ok}/${trendy.length}`);
  console.log('(If the title Open Library gives is a DIFFERENT book, the ISBN in trendy_books.csv is wrong: fix it or clear it.)\n');

  const seedPath = path.join(__dirname, '..', '..', 'database', 'init', '02-seed.sql');
  const isbns = [...fs.readFileSync(seedPath, 'utf8').matchAll(/covers\.openlibrary\.org\/b\/isbn\/(\d{13})-L\.jpg/g)].map((m) => m[1]);
  const step = Math.max(1, Math.floor(isbns.length / 30));
  const sample = isbns.filter((_, i) => i % step === 0).slice(0, 30);
  console.log(`--- Sample of ${sample.length} books from the seed file ---`);
  let ok2 = 0;
  for (const isbn of sample) { if (await coverOk(isbn)) ok2++; await sleep(250); }
  console.log(`Sample with a cover: ${ok2}/${sample.length} (${Math.round((100 * ok2) / sample.length)}%)`);
})();
