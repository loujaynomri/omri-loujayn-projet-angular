import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ChallengeService } from './challenge.service';

describe('ChallengeService', () => {
  let service: ChallengeService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ChallengeService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('loads the challenge of a year', () => {
    service.get(2026).subscribe();
    const req = http.expectOne((r) => r.url === '/api/me/challenges');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('year')).toBe('2026');
    req.flush({});
  });

  it('loads the current year when no year is given', () => {
    service.get().subscribe();
    const req = http.expectOne((r) => r.url === '/api/me/challenges');
    expect(req.request.params.has('year')).toBe(false);
    req.flush({});
  });

  it('sets and removes a goal', () => {
    service.setGoal(2026, 40).subscribe();
    const put = http.expectOne('/api/me/challenges/2026');
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ goal: 40 });
    put.flush({});
    service.removeGoal(2026).subscribe();
    const del = http.expectOne('/api/me/challenges/2026');
    expect(del.request.method).toBe('DELETE');
    del.flush(null);
  });
});
