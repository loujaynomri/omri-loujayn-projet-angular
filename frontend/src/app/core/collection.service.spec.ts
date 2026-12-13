import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CollectionService } from './collection.service';

describe('CollectionService', () => {
  let service: CollectionService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(CollectionService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('browses the public collections with sort, page and search', () => {
    service.list('liked', 2, 12, 'autumn').subscribe();
    const req = http.expectOne((r) => r.url === '/api/collections');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('sort')).toBe('liked');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('q')).toBe('autumn');
    req.flush({ data: [], page: 2, limit: 12, total: 0, totalPages: 1 });
  });

  it('asks for my collections with the book to check', () => {
    service.mine(7).subscribe();
    const req = http.expectOne((r) => r.url === '/api/collections/mine');
    expect(req.request.params.get('bookId')).toBe('7');
    req.flush([]);
  });

  it('creates a collection with POST', () => {
    service.create({ title: 'Books for Autumn', description: null, visibility: 'public' }).subscribe();
    const req = http.expectOne('/api/collections');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.title).toBe('Books for Autumn');
    req.flush({});
  });

  it('adds, removes and reorders books', () => {
    service.addBook(3, 12).subscribe();
    const add = http.expectOne('/api/collections/3/books');
    expect(add.request.method).toBe('POST');
    expect(add.request.body).toEqual({ bookId: 12 });
    add.flush({});

    service.removeBook(3, 12).subscribe();
    expect(http.expectOne('/api/collections/3/books/12').request.method).toBe('DELETE');

    service.reorder(3, [5, 2, 9]).subscribe();
    const order = http.expectOne('/api/collections/3/order');
    expect(order.request.method).toBe('PUT');
    expect(order.request.body).toEqual({ bookIds: [5, 2, 9] });
    order.flush({});
  });

  it('uploads the cover picture as multipart form data, and removes it', () => {
    const file = new File(['x'], 'cover.png', { type: 'image/png' });
    service.setCover(3, file).subscribe();
    const up = http.expectOne('/api/collections/3/cover');
    expect(up.request.method).toBe('PUT');
    expect(up.request.body instanceof FormData).toBe(true);
    expect((up.request.body as FormData).get('image')).toBeTruthy();
    up.flush({});

    service.removeCover(3).subscribe();
    expect(http.expectOne('/api/collections/3/cover').request.method).toBe('DELETE');
  });

  it('likes and unlikes a collection', () => {
    service.like(3).subscribe();
    expect(http.expectOne('/api/collections/3/like').request.method).toBe('PUT');
    service.unlike(3).subscribe();
    expect(http.expectOne('/api/collections/3/like').request.method).toBe('DELETE');
  });
});
