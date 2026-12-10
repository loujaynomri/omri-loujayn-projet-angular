import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { LibraryService } from './library.service';
import { LibraryEntry } from './models';

const entry = (id: number, status: LibraryEntry['status']): LibraryEntry => ({
  id, status, rating: null, review: null, dateAdded: '2026-12-01T10:00:00', startDate: null, finishDate: null,
  book: { id: id * 10, title: 'Book ' + id, author: { id: 1, name: 'Author' }, coverUrl: null, publicationYear: 2020 }, boardId: null, boardVisibility: null,
});

describe('LibraryService', () => {
  let service: LibraryService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    service = TestBed.inject(LibraryService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('loads the library and splits it into shelves (signals)', () => {
    service.load().subscribe();
    http.expectOne('/api/me/library').flush([entry(1, 'read'), entry(2, 'tbr'), entry(3, 'read')]);
    expect(service.read().length).toBe(2);
    expect(service.tbr().length).toBe(1);
    expect(service.reading().length).toBe(0);
  });

  it('moves a book to another shelf with PATCH and updates the shelves', () => {
    service.load().subscribe();
    http.expectOne('/api/me/library').flush([entry(1, 'tbr')]);
    service.update(1, { status: 'read' }).subscribe();
    const req = http.expectOne('/api/me/library/1');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'read' });
    req.flush(entry(1, 'read'));
    expect(service.tbr().length).toBe(0);
    expect(service.read().length).toBe(1);
  });

  it('finds the entry of a book', () => {
    service.load().subscribe();
    http.expectOne('/api/me/library').flush([entry(2, 'reading')]);
    expect(service.entryFor(20)?.status).toBe('reading');
    expect(service.entryFor(99)).toBeUndefined();
  });
});
