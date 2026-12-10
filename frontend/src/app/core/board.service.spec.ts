import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { BoardService } from './board.service';

describe('BoardService', () => {
  let service: BoardService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(BoardService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('makes a board public with PUT /api/boards/:id', () => {
    service.update(5, { visibility: 'public' }).subscribe();
    const req = http.expectOne('/api/boards/5');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ visibility: 'public' });
    req.flush({});
  });

  it('adds a quote to a board', () => {
    service.addQuote(5, { quoteText: 'Hello', pageNumber: 3, personalNote: null, style: 'wine' }).subscribe();
    const req = http.expectOne('/api/boards/5/quotes');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.quoteText).toBe('Hello');
    req.flush({});
  });

  it('uploads a picture as multipart form data', () => {
    const file = new File(['x'], 'a.png', { type: 'image/png' });
    service.uploadImage(5, file, 'alt text', '').subscribe();
    const req = http.expectOne('/api/boards/5/images');
    expect(req.request.body instanceof FormData).toBe(true);
    expect((req.request.body as FormData).get('altText')).toBe('alt text');
    expect((req.request.body as FormData).get('caption')).toBeNull(); // empty caption is not sent
    req.flush({});
  });
});
