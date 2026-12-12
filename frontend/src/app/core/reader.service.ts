import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PublicShelf, ReaderProfile, Shelf } from './models';

// Calls about OTHER readers: public profile and public shelves (reached by clicking a username).
@Injectable({ providedIn: 'root' })
export class ReaderService {
  private readonly http = inject(HttpClient);

  profile(username: string): Observable<ReaderProfile> { return this.http.get<ReaderProfile>(`/api/users/${encodeURIComponent(username)}`); }
  shelf(username: string, status: Shelf): Observable<PublicShelf> { return this.http.get<PublicShelf>(`/api/users/${encodeURIComponent(username)}/shelves/${status}`); }
}
