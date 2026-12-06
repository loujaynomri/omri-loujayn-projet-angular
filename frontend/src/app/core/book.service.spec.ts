import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BookService } from './book.service';
import { BookPage } from './models';

describe('BookService', () => {
  let service: BookService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(BookService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify()); // fails the test if an unexpected request was made

  it('calls GET /api/books with the filters as query parameters', () => {
    const page: BookPage = { data: [], page: 2, limit: 12, total: 0, totalPages: 1 };
    let result: BookPage | undefined;

    service.list({ q: 'hunger', genre: 'Fantasy', minRating: 4, page: 2 }).subscribe((p) => (result = p));

    const req = http.expectOne((r) => r.url === '/api/books');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('q')).toBe('hunger');
    expect(req.request.params.get('genre')).toBe('Fantasy');
    expect(req.request.params.get('minRating')).toBe('4');
    expect(req.request.params.get('page')).toBe('2');
    req.flush(page);

    expect(result).toEqual(page);
  });

  it('does not send empty filters', () => {
    service.list({ q: '', genre: undefined }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/books');
    expect(req.request.params.keys()).toEqual([]);
    req.flush({ data: [], page: 1, limit: 12, total: 0, totalPages: 1 });
  });

  it('gets one book by id', () => {
    service.get(7).subscribe();
    const req = http.expectOne('/api/books/7');
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('gets the trending books and the genres', () => {
    service.trending(5).subscribe();
    const t = http.expectOne((r) => r.url === '/api/books/trending');
    expect(t.request.params.get('limit')).toBe('5');
    t.flush([]);

    service.genres().subscribe();
    http.expectOne('/api/genres').flush([]);
  });
});
