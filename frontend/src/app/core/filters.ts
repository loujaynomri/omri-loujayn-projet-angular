// The Discover page keeps its filters in the URL (?genre=Romance&minRating=4&page=2),
// so a search can be shared, bookmarked, and the browser's back button works.
import { BookFilters, SortKey } from './models';

const SORTS: SortKey[] = ['popular', 'rating', 'title', 'year', 'added'];

interface ParamReader { get(name: string): string | null; }

const toInt = (v: string | null): number | undefined => {
  if (v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isInteger(n) ? n : undefined;
};

export function filtersFromParams(params: ParamReader): BookFilters {
  const sort = params.get('sort') as SortKey | null;
  const minRating = params.get('minRating');
  const page = toInt(params.get('page'));
  return {
    q: params.get('q')?.trim() || undefined,
    genre: params.get('genre') || undefined,
    author: params.get('author') || undefined,
    year: toInt(params.get('year')),
    yearFrom: toInt(params.get('yearFrom')),
    yearTo: toInt(params.get('yearTo')),
    minRating: minRating && !Number.isNaN(Number(minRating)) && Number(minRating) > 0 ? Number(minRating) : undefined,
    sort: sort && SORTS.includes(sort) ? sort : 'popular',
    page: page && page > 0 ? page : 1,
  };
}

// Only keeps the values that differ from the defaults, so the URL stays short.
export function filtersToParams(f: BookFilters): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  if (f.q) out['q'] = f.q;
  if (f.genre) out['genre'] = f.genre;
  if (f.author) out['author'] = f.author;
  if (f.year !== undefined) out['year'] = f.year;
  if (f.yearFrom !== undefined) out['yearFrom'] = f.yearFrom;
  if (f.yearTo !== undefined) out['yearTo'] = f.yearTo;
  if (f.minRating) out['minRating'] = f.minRating;
  if (f.sort && f.sort !== 'popular') out['sort'] = f.sort;
  if (f.page && f.page > 1) out['page'] = f.page;
  return out;
}

export function hasActiveFilters(f: BookFilters): boolean {
  return Object.keys(filtersToParams(f)).length > 0;
}
