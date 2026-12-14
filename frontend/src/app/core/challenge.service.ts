import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Challenge } from './models';

// The yearly reading challenge: a goal for the year and the progress made with the books marked as Read.
@Injectable({ providedIn: 'root' })
export class ChallengeService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/me/challenges';

  get(year?: number): Observable<Challenge> {
    let params = new HttpParams();
    if (year !== undefined) params = params.set('year', year);
    return this.http.get<Challenge>(this.url, { params });
  }

  setGoal(year: number, goal: number): Observable<Challenge> {
    return this.http.put<Challenge>(`${this.url}/${year}`, { goal });
  }

  removeGoal(year: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${year}`);
  }
}
