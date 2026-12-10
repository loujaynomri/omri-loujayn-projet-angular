import { LibraryEntry } from '../core/models';

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// file names of the folder pictures in /public/folders (one per month)
export const MONTH_FILES = MONTH_NAMES.map((m) => m.toLowerCase());

export interface MonthFolder { month: number; books: LibraryEntry[]; } // month: 1..12

// The day a book counts as read. Old rows without a finish date fall back to the day they were added.
export const readDate = (e: LibraryEntry): string => (e.finishDate ?? e.dateAdded).slice(0, 10);

// Years to offer in the select: every year from the current one back to 1950 (a reader may have read books before joining Curio),
// plus any older year that already holds a book.
export const FIRST_YEAR = 1950;
export function allYears(entries: LibraryEntry[], currentYear: number, from = FIRST_YEAR): number[] {
  const years = new Set<number>();
  for (let y = currentYear; y >= from; y--) years.add(y);
  entries.forEach((e) => years.add(Number(readDate(e).slice(0, 4))));
  return [...years].sort((a, b) => b - a);
}

// One line per month, shown when a month holds no book
const EMPTY_LINES = [
  'January slept in. No pages turned.',
  'Not a single book in February. The shelf is pretending it did not notice.',
  'March came and went without a chapter.',
  'April showers, but no bookish ones.',
  'May is quiet. The bookmarks are lonely.',
  'June is empty. Even the sun is waiting for a story.',
  'July: zero books, maximum beach (or so we hope).',
  'August left the library untouched.',
  'September is blank. The new term ate the reading time.',
  'October has no books, only spooky silence.',
  'November is empty. Cosy blanket, no book yet.',
  'December is bare. Maybe a book is under the tree?',
];
export const emptyLine = (month: number): string => EMPTY_LINES[month - 1];

// 12 folders for one year. Books keep the order of the list they come from (so the sort chosen by the reader still applies).
export function groupByMonth(entries: LibraryEntry[], year: number): MonthFolder[] {
  const folders: MonthFolder[] = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, books: [] }));
  for (const e of entries) {
    const d = readDate(e);
    if (Number(d.slice(0, 4)) === year) folders[Number(d.slice(5, 7)) - 1].books.push(e);
  }
  return folders;
}

// The most recent month of the list that holds at least one book (used to open a folder by default)
export function latestMonthWithBooks(folders: MonthFolder[]): number | null {
  for (let i = folders.length - 1; i >= 0; i--) if (folders[i].books.length) return folders[i].month;
  return null;
}
