import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthResponse, User } from './models';

export interface Availability { username?: boolean; email?: boolean; } // true = free to use

// Calls of the settings page (username, email, password, delete account).
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);

  availability(q: { username?: string; email?: string }): Observable<Availability> {
    let params = new HttpParams();
    if (q.username !== undefined) params = params.set('username', q.username);
    if (q.email !== undefined) params = params.set('email', q.email);
    return this.http.get<Availability>('/api/me/availability', { params });
  }

  changeUsername(username: string): Observable<AuthResponse> {
    return this.http.patch<AuthResponse>('/api/me/username', { username });
  }

  // an empty text removes the bio
  changeBio(bio: string): Observable<User> {
    return this.http.patch<User>('/api/me/bio', { bio });
  }

  changeEmail(email: string, currentPassword: string): Observable<User> {
    return this.http.patch<User>('/api/me/email', { email, currentPassword });
  }

  changePassword(currentPassword: string, newPassword: string, confirmPassword: string): Observable<void> {
    return this.http.put<void>('/api/me/password', { currentPassword, newPassword, confirmPassword });
  }

  deleteAccount(currentPassword: string): Observable<void> {
    return this.http.delete<void>('/api/me', { body: { currentPassword } });
  }
}
