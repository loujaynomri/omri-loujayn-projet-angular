import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ReportService } from './report.service';
import { REPORT_CATEGORIES, TARGET_LABELS } from '../shared/report-categories';

describe('ReportService', () => {
  let service: ReportService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ReportService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('sends a report with its reason and details', () => {
    service.send({ targetType: 'board_comment', targetId: 7, category: 'hate_speech', details: 'racist remark' }).subscribe();
    const req = http.expectOne('/api/reports');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ targetType: 'board_comment', targetId: 7, category: 'hate_speech', details: 'racist remark' });
    req.flush({ id: 1, status: 'open' });
  });

  it('offers the reasons of the API, "something else" last', () => {
    expect(REPORT_CATEGORIES.map((c) => c.value)).toContain('hate_speech');
    expect(REPORT_CATEGORIES[REPORT_CATEGORIES.length - 1].value).toBe('other');
    expect(Object.keys(TARGET_LABELS)).toEqual(['board', 'board_comment', 'book_comment', 'collection', 'image']);
  });
});
