import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { LibraryEntry, LibraryUpdate, Shelf, User, Visibility } from './models';

// The reader's library. The list lives in ONE signal; the three shelves, the counts and "is this book in my library?"
// are computed from it, so every component updates by itself after each API call.
@Injectable({ providedIn: 'root' })
export class LibraryService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = '/api/me/library';

  constructor() {
    // when the reader logs out, forget the library (the next reader must never see it)
    effect(() => { if (!this.auth.isLoggedIn()) this.clear(); });
  }

  private readonly _entries = signal<LibraryEntry[]>([]);
  private readonly _loaded = signal(false);
  readonly entries = this._entries.asReadonly();
  readonly loaded = this._loaded.asReadonly();

  readonly read = computed(() => this._entries().filter((e) => e.status === 'read'));
  readonly tbr = computed(() => this._entries().filter((e) => e.status === 'tbr'));
  readonly reading = computed(() => this._entries().filter((e) => e.status === 'reading'));

  // the library entry of a book, or undefined if the book is not in the library
  entryFor(bookId: number): LibraryEntry | undefined {
    return this._entries().find((e) => e.book.id === bookId);
  }

  // Loads the library once per session (call it from any page that needs it)
  ensureLoaded(): void {
    // administrators have no library (the API answers 403), so there is nothing to wait for
    if (!this._loaded() && this.auth.isLoggedIn() && !this.auth.isAdmin()) this.load().subscribe();
  }

  load(): Observable<LibraryEntry[]> {
    return this.http.get<LibraryEntry[]>(this.url).pipe(tap((list) => { this._entries.set(list); this._loaded.set(true); }));
  }

  add(bookId: number, status: Shelf, dates: { startDate?: string | null; finishDate?: string | null } = {}): Observable<LibraryEntry> {
    const body: Record<string, unknown> = { bookId, status };
    if (dates.startDate) body['startDate'] = dates.startDate;
    if (dates.finishDate) body['finishDate'] = dates.finishDate;
    return this.http.post<LibraryEntry>(this.url, body).pipe(tap((e) => this._entries.update((l) => [e, ...l])));
  }

  update(id: number, changes: LibraryUpdate): Observable<LibraryEntry> {
    return this.http.patch<LibraryEntry>(`${this.url}/${id}`, changes).pipe(tap((e) => this._entries.update((l) => l.map((x) => (x.id === id ? e : x)))));
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(tap(() => this._entries.update((l) => l.filter((x) => x.id !== id))));
  }

  setShelfVisibility(shelf: Shelf, visibility: Visibility): Observable<User> {
    const field = { read: 'readVisibility', tbr: 'tbrVisibility', reading: 'readingVisibility' }[shelf];
    return this.http.patch<User>('/api/me/privacy', { [field]: visibility }).pipe(tap((u) => this.auth.setUser(u)));
  }

  // The CSV needs the login token, so it is fetched with HttpClient and saved as a file by the browser
  exportCsv(): Observable<Blob> {
    return this.http.get(`${this.url}/export`, { responseType: 'blob' });
  }

  // Forget everything (called on logout so the next reader never sees the previous library)
  clear(): void { this._entries.set([]); this._loaded.set(false); }
}
