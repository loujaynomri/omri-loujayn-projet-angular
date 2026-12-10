import { LibraryEntry } from '../core/models';
import { allYears, emptyLine, groupByMonth, latestMonthWithBooks } from './month-folders';

const book = (id: number, finishDate: string | null): LibraryEntry => ({
  id, status: 'read', rating: null, review: null, dateAdded: '2026-12-01T10:00:00', startDate: null, finishDate,
  book: { id, title: 'Book ' + id, author: { id: 1, name: 'A' }, coverUrl: null, publicationYear: 2000 }, boardId: null, boardVisibility: null,
});

describe('month folders', () => {
  const list = [book(1, '2026-03-05'), book(2, '2026-03-28'), book(3, '2025-11-02'), book(4, null)];

  it('always gives 12 folders and puts each book in the month it was finished', () => {
    const f = groupByMonth(list, 2026);
    expect(f.length).toBe(12);
    expect(f[2].books.map((b) => b.id)).toEqual([1, 2]);
    expect(f[10].books.length).toBe(0); // November 2026 is empty (the 2025 book is not here)
  });

  it('uses the day the book was added when there is no finish date', () => {
    expect(groupByMonth(list, 2026)[11].books.map((b) => b.id)).toEqual([4]); // December
  });

  it('lists every year from now back to 1950, newest first', () => {
    const y = allYears(list, 2026);
    expect(y[0]).toBe(2026);
    expect(y[y.length - 1]).toBe(1950);
    expect(y.length).toBe(77);
    expect(y).toContain(1999);
  });

  it('adds a year older than 1950 when a book was read then', () => {
    expect(allYears([book(9, '1948-05-01')], 2026).at(-1)).toBe(1948);
  });

  it('has a funny line for each month', () => {
    for (let m = 1; m <= 12; m++) expect(emptyLine(m).length).toBeGreaterThan(10);
  });

  it('finds the latest month with books', () => {
    expect(latestMonthWithBooks(groupByMonth(list, 2026))).toBe(12);
    expect(latestMonthWithBooks(groupByMonth([], 2026))).toBeNull();
  });
});
