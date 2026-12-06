import { convertToParamMap } from '@angular/router';
import { filtersFromParams, filtersToParams, hasActiveFilters } from './filters';

describe('filters <-> URL', () => {
  it('reads the filters from the query parameters', () => {
    const f = filtersFromParams(convertToParamMap({ q: ' dune ', genre: 'Fantasy', yearFrom: '2000', minRating: '4', sort: 'year', page: '3' }));
    expect(f).toMatchObject({ q: 'dune', genre: 'Fantasy', yearFrom: 2000, minRating: 4, sort: 'year', page: 3 });
  });

  it('falls back to safe defaults for invalid values', () => {
    const f = filtersFromParams(convertToParamMap({ sort: 'hack', page: '-2', yearFrom: 'abc', minRating: 'x' }));
    expect(f.sort).toBe('popular');
    expect(f.page).toBe(1);
    expect(f.yearFrom).toBeUndefined();
    expect(f.minRating).toBeUndefined();
  });

  it('writes only the non-default values', () => {
    expect(filtersToParams({ q: 'x', sort: 'popular', page: 1 })).toEqual({ q: 'x' });
    expect(filtersToParams({ genre: 'Romance', sort: 'rating', page: 2 })).toEqual({ genre: 'Romance', sort: 'rating', page: 2 });
  });

  it('knows when filters are active', () => {
    expect(hasActiveFilters({ sort: 'popular', page: 1 })).toBe(false);
    expect(hasActiveFilters({ genre: 'Romance' })).toBe(true);
  });
});
