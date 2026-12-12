// "Partial" dates: a reader often remembers only the MONTH and the YEAR they read a book, not the day.
// The API accepts 'YYYY-MM' (month precision) or 'YYYY-MM-DD' (day precision).
// In the database a month is stored as a real DATE so sorting and the CHECK (finish >= start) keep working:
//   a START month is stored as its first day, a FINISH month as its last day, and the precision column remembers 'month'.
const lastDayOf = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();

// '2026-03' -> { date: '2026-03-01', precision: 'month' } (start) / { date: '2026-03-31', precision: 'month' } (finish)
// '2026-03-15' -> { date: '2026-03-15', precision: 'day' }. Returns null when the text is not a real month / date.
function parsePartial(text, edge = 'start') {
  if (typeof text !== 'string') return null;
  const m = text.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
  if (!m) return null;
  const year = Number(m[1]); const month = Number(m[2]);
  if (year < 1000 || month < 1 || month > 12) return null;
  if (m[3] === undefined) {
    const day = edge === 'finish' ? lastDayOf(year, month) : 1;
    return { date: `${m[1]}-${m[2]}-${String(day).padStart(2, '0')}`, precision: 'month' };
  }
  const day = Number(m[3]);
  if (day < 1 || day > lastDayOf(year, month)) return null;
  return { date: text, precision: 'day' };
}

// What the API sends back: 'YYYY-MM' for a month, 'YYYY-MM-DD' for a day, null when there is no date.
const displayDate = (date, precision) => (date ? (precision === 'month' ? String(date).slice(0, 7) : String(date).slice(0, 10)) : null);

module.exports = { parsePartial, displayDate, lastDayOf };
