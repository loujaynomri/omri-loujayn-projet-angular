import { BookSummary } from '../core/models';
import { authorFacts } from './author-facts';

const book = (id: number, author: string, year: number | null, rating: number | null, genres: string[]): BookSummary => ({
  id, title: 'Book ' + id, author: { id: 1, name: author }, publicationYear: year, language: 'en', coverUrl: null, isTrending: false, rating, ratingsCount: 10, genres,
});

describe('authorFacts', () => {
  const found = [
    book(1, 'Stephen King', 1977, 4.2, ['Horror', 'Fiction']), book(2, 'Stephen King', 1986, 4.4, ['Horror']),
    book(3, 'Barbara Kingsolver', 1998, 4.0, ['Fiction']),   // found by the same search, but not the same author
    book(4, 'stephen  king', null, null, ['Fiction']),         // same name written differently
  ];
  const f = authorFacts(found, 'Stephen King');

  it('keeps only the books of that exact author, newest first', () => {
    expect(f.books.map((b) => b.id)).toEqual([2, 1, 4]);
  });
  it('computes years, average rating and main genres', () => {
    expect(f.firstYear).toBe(1977);
    expect(f.lastYear).toBe(1986);
    expect(f.averageRating).toBe(4.3);
    expect(f.topGenres[0]).toBe('Fiction'); // 3 books (ties broken by count, then name): Fiction 2 vs Horror 2 -> alphabetical
  });
  it('handles an author with no match', () => {
    expect(authorFacts(found, 'Nobody').books).toEqual([]);
    expect(authorFacts(found, 'Nobody').averageRating).toBeNull();
  });
});
