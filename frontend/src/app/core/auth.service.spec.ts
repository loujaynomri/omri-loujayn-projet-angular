import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { AuthResponse } from './models';

const response: AuthResponse = {
  token: 'abc.def.ghi',
  user: { id: 1, username: 'admin', email: 'admin@curio.local', role: 'admin', bio: null, avatarPath: null, readVisibility: 'public', tbrVisibility: 'public', readingVisibility: 'public', createdAt: '2026-01-01' },
};

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  it('starts logged out', () => {
    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.token).toBeNull();
  });

  it('stores the token and updates the signals after login', () => {
    auth.login('admin@curio.local', 'Admin123!').subscribe();
    const req = http.expectOne('/api/auth/login');
    expect(req.request.body).toEqual({ email: 'admin@curio.local', password: 'Admin123!' });
    req.flush(response);

    expect(auth.token).toBe('abc.def.ghi');
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.isAdmin()).toBe(true);
    expect(auth.user()?.username).toBe('admin');
  });

  it('forgets everything on logout', () => {
    auth.login('a@b.c', 'x').subscribe();
    http.expectOne('/api/auth/login').flush(response);

    auth.logout();

    expect(auth.token).toBeNull();
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('restores the session from a saved token', () => {
    localStorage.setItem('curio_token', 'saved');
    auth.restoreSession().subscribe();
    http.expectOne('/api/auth/me').flush(response.user);
    expect(auth.user()?.email).toBe('admin@curio.local');
  });

  it('clears an invalid saved token', () => {
    localStorage.setItem('curio_token', 'expired');
    auth.restoreSession().subscribe();
    http.expectOne('/api/auth/me').flush({ message: 'expired' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.token).toBeNull();
    expect(auth.isLoggedIn()).toBe(false);
  });
});
