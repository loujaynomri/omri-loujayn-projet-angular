import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, of, tap } from 'rxjs';
import { AuthResponse, User } from './models';

const TOKEN_KEY = 'curio_token';

// Who is logged in? The answer lives in a Signal: every component that reads it updates by itself.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _user = signal<User | null>(null);
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => this._user() !== null);
  readonly isAdmin = computed(() => this._user()?.role === 'admin');

  get token(): string | null {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  }

  // Called once when the app starts: if a token was saved, ask the API who it belongs to.
  restoreSession(): Observable<User | null> {
    if (!this.token) return of(null);
    return this.http.get<User>('/api/auth/me').pipe(
      tap((u) => this._user.set(u)),
      catchError(() => { this.clearSession(); return of(null); }),
    );
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', { email, password }).pipe(tap((r) => this.setSession(r)));
  }

  register(username: string, email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/register', { username, email, password }).pipe(tap((r) => this.setSession(r)));
  }

  // Used when the API returns a fresh copy of the user (e.g. after changing a shelf's privacy)
  setUser(user: User): void { this._user.set(user); }

  // After the account changes (e.g. a new username means a new token), store the fresh token and user
  updateSession(r: AuthResponse): void { this.setSession(r); }

  logout(): void {
    this.clearSession();
    this.router.navigate(['/']);
  }

  clearSession(): void {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
    this._user.set(null);
  }

  private setSession(r: AuthResponse): void {
    try { localStorage.setItem(TOKEN_KEY, r.token); } catch { /* storage unavailable */ }
    this._user.set(r.user);
  }
}
