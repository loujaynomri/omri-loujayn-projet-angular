// The yearly reading challenge: a goal ("71 books in 2026") compared with the books the reader finished that year.
// A book counts for the year of its finish date (a Read book without a date counts for the year it was added).
const db = require('../db');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysInYear = (y) => (isLeap(y) ? 366 : 365);
function dayOfYear(d) {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  return Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - start) / 86400000);
}

// the 15 achievements of a year: 12 months with at least one finished book + 3 about the goal / the pace
function buildAchievements(year, months, read, goal) {
  const list = MONTHS.map((name, i) => ({
    key: `month-${i + 1}`, label: `${name} Reader`, description: `Finish a book in ${name} ${year}`, earned: months[i] > 0,
  }));
  list.push({ key: 'halfway', label: 'Halfway there', description: 'Read half of your yearly goal', earned: !!goal && read >= Math.ceil(goal / 2) });
  list.push({ key: 'goal', label: 'Goal reached', description: 'Reach your yearly goal', earned: !!goal && read >= goal });
  list.push({ key: 'five-month', label: 'Five in a month', description: 'Finish five books in a single month', earned: months.some((n) => n >= 5) });
  return list;
}

// Pure function (easy to test): everything the page shows, from the goal and the finished books.
function buildSummary({ year, goal, books, years }, now = new Date()) {
  const thisYear = now.getUTCFullYear();
  const diy = daysInYear(year);
  const read = books.length;
  const months = Array(12).fill(0);
  for (const b of books) months[Number(b.finishedOn.slice(5, 7)) - 1] += 1;
  const doy = year === thisYear ? dayOfYear(now) : year < thisYear ? diy : 0;
  const daysLeft = diy - doy;
  let pace = null;
  if (goal && year === thisYear) {
    const expected = Math.round((goal * doy) / diy);
    pace = { expected, diff: read - expected };
  }
  return {
    year,
    goal: goal ?? null,
    read,
    percent: goal ? Math.min(100, Math.round((read / goal) * 100)) : null,
    completed: !!goal && read >= goal,
    daysLeft,
    pace,
    months: months.map((count, i) => ({ month: i + 1, name: MONTHS[i], count })),
    achievements: buildAchievements(year, months, read, goal),
    books,
    years,
  };
}

async function finishedBooks(userId, year) {
  const [rows] = await db.query(
    `SELECT b.id, b.title, b.cover_url, a.name AS author_name, ub.rating,
            COALESCE(ub.finish_date, DATE(ub.date_added)) AS finished_on
     FROM user_books ub
     JOIN books b ON b.id = ub.book_id
     JOIN authors a ON a.id = b.author_id
     WHERE ub.user_id = ? AND ub.status = 'read' AND YEAR(COALESCE(ub.finish_date, DATE(ub.date_added))) = ?
     ORDER BY finished_on DESC, ub.id DESC`,
    [userId, year],
  );
  return rows.map((r) => ({
    id: r.id, title: r.title, author: r.author_name, coverUrl: r.cover_url, rating: r.rating,
    finishedOn: typeof r.finished_on === 'string' ? r.finished_on : new Date(r.finished_on).toISOString().slice(0, 10),
  }));
}

// the years the reader can browse: every year with a finished book or a goal, plus this year and the next one
async function yearsOf(userId, now = new Date()) {
  const [rows] = await db.query(
    `SELECT YEAR(COALESCE(finish_date, DATE(date_added))) AS y FROM user_books WHERE user_id = ? AND status = 'read'
     UNION SELECT year AS y FROM reading_goals WHERE user_id = ?`,
    [userId, userId],
  );
  const set = new Set(rows.map((r) => Number(r.y)));
  set.add(now.getUTCFullYear());
  set.add(now.getUTCFullYear() + 1);
  return [...set].sort((a, b) => b - a);
}

async function getChallenge(userId, year) {
  const [goalRows] = await db.query('SELECT goal FROM reading_goals WHERE user_id = ? AND year = ?', [userId, year]);
  const [books, years] = await Promise.all([finishedBooks(userId, year), yearsOf(userId)]);
  return buildSummary({ year, goal: goalRows.length ? goalRows[0].goal : null, books, years });
}

async function setGoal(userId, year, goal) {
  await db.query(
    'INSERT INTO reading_goals (user_id, year, goal) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE goal = VALUES(goal)',
    [userId, year, goal],
  );
  return getChallenge(userId, year);
}

async function removeGoal(userId, year) {
  await db.query('DELETE FROM reading_goals WHERE user_id = ? AND year = ?', [userId, year]);
}

module.exports = { getChallenge, setGoal, removeGoal, buildSummary, buildAchievements, daysInYear };
