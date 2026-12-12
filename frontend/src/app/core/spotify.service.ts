import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of, shareReplay } from 'rxjs';
import { SpotifyMeta } from './models';

// Title, cover and main colour of a Spotify link (asked to our API, which asks Spotify). Cached per link.
@Injectable({ providedIn: 'root' })
export class SpotifyService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, Observable<SpotifyMeta | null>>();

  meta(url: string): Observable<SpotifyMeta | null> {
    let o = this.cache.get(url);
    if (!o) {
      o = this.http.get<SpotifyMeta>('/api/spotify/meta', { params: { url } }).pipe(catchError(() => of(null)), shareReplay(1));
      this.cache.set(url, o);
    }
    return o;
  }
}
