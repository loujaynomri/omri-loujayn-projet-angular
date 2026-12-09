import { LibraryEntry } from '../core/models';

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// file names of the folder pictures in /public/folders (one per month)
export const MONTH_FILES = MONTH_NAMES.map((m) => m.toLowerCase());

export interface MonthFolder { month: number; books: LibraryEntry[]; } // month: 1..12

// The day a book counts as read. Old rows without a finish date fall back to the day they were added.
export const readDate = (e: LibraryEntry): string => (e.finishDate ?? e.dateAdded).slice(0, 10);

// Years to offer in the select: every year with a read book, plus the current one, newest first.
export function yearsOf(entries: LibraryEntry[], currentYear: number): number[] {
  const years = new Set<number>([currentYear]);
  entries.forEach((e) => years.add(Number(readDate(e).slice(0, 4))));
  return [...years].sort((a, b) => b - a);
}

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