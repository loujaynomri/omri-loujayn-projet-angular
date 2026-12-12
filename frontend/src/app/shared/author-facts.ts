import { BookSummary } from '../core/models';

export interface AuthorFacts {
  books: BookSummary[];          // only the books of THIS author, newest first
  firstYear: number | null;
  lastYear: number | null;
  averageRating: number | null;
  topGenres: string[];
}

const norm = (s: string): string => s.trim().toLowerCase().replace(/\s+/g, ' ');

// The catalogue search matches pieces of names ("King" finds "Stephen King" and "Kingsolver"), so we keep only the exact author.
export function authorFacts(found: BookSummary[], name: string): AuthorFacts {
  const books = found.filter((b) => norm(b.author.name) === norm(name))
    .sort((a, b) => (b.publicationYear ?? 0) - (a.publicationYear ?? 0) || a.title.localeCompare(b.title));
  const years = books.map((b) => b.publicationYear).filter((y): y is number => !!y);
  const rated = books.filter((b) => b.rating);
  const genres = new Map<string, number>();
  books.forEach((b) => b.genres.forEach((g) => genres.set(g, (genres.get(g) ?? 0) + 1)));
  return {
    books,
    firstYear: years.length ? Math.min(...years) : null,
    lastYear: years.length ? Math.max(...years) : null,
    averageRating: rated.length ? Math.round((rated.reduce((s, b) => s + Number(b.rating), 0) / rated.length) * 10) / 10 : null,
    topGenres: [...genres.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5).map(([g]) => g),
  };
}
