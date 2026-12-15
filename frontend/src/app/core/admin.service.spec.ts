import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AdminService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('lists the reports with the status, the type and the page', () => {
    service.reports({ status: 'open', type: 'board', page: 2 }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/admin/reports');
    expect(req.request.params.get('status')).toBe('open');
    expect(req.request.params.get('type')).toBe('board');
    expect(req.request.params.get('page')).toBe('2');
    req.flush({ data: [], page: 2, limit: 8, total: 0, totalPages: 1 });
  });

  it('does not send an empty type filter', () => {
    service.reports({ status: 'all', type: '', page: 1 }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/admin/reports');
    expect(req.request.params.has('type')).toBe(false);
    req.flush({});
  });

  it('decides a report, with an optional note', () => {
    service.resolve(5, 'remove_content', '  racist  ').subscribe();
    const req = http.expectOne('/api/admin/reports/5/resolve');
    expect(req.request.body).toEqual({ action: 'remove_content', note: 'racist' });
    req.flush({});
    service.resolve(6, 'dismiss', '').subscribe();
    expect(http.expectOne('/api/admin/reports/6/resolve').request.body).toEqual({ action: 'dismiss', note: null });
  });

  it('creates, edits and deletes books', () => {
    const book = { title: 'T', authorName: 'A' };
    service.createBook(book).subscribe();
    expect(http.expectOne('/api/books').request.method).toBe('POST');
    service.updateBook(3, book).subscribe();
    expect(http.expectOne('/api/books/3').request.method).toBe('PUT');
    service.deleteBook(3).subscribe();
    expect(http.expectOne('/api/books/3').request.method).toBe('DELETE');
  });
});
