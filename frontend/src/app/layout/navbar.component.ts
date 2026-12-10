import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ConfirmService } from '../core/confirm.service';
import { AvatarComponent } from '../shared/avatar.component';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, AvatarComponent],
  template: `
    <header class="bar">
      <nav class="container inner" aria-label="Main">
        <a routerLink="/" class="brand" aria-label="Curio de Literatura, home">
          <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#7a1f2b"/><path d="M10 6h12v20l-6-5-6 5z" fill="#f6efe0"/></svg>
          <span>Curio</span>
        </a>

        <ul class="links">
          <li><a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Discover</a></li>
          <li><a routerLink="/community" routerLinkActive="active">Community</a></li>
          @if (auth.isLoggedIn()) { <li><a routerLink="/library" routerLinkActive="active">My library</a></li> }
        </ul>

        <div class="account">
          @if (auth.user(); as user) {
            <a routerLink="/settings" routerLinkActive="active" class="who" aria-label="Profile and settings" title="Profile & settings">
              <app-avatar [username]="user.username" [size]="38" />
              <span class="name">{{ user.username }}</span>
              @if (auth.isAdmin()) { <span class="role">admin</span> }
            </a>
            <button type="button" class="btn btn-ghost btn-small" (click)="logout()">Log out</button>
          } @else {
            <a routerLink="/login" class="btn btn-ghost btn-small">Log in</a>
            <a routerLink="/register" class="btn btn-primary btn-small">Join Curio</a>
          }
        </div>
      </nav>
    </header>
  `,
  styles: `
    .bar { position: sticky; top: 0; z-index: 50; background: var(--nav-bg); backdrop-filter: blur(8px); border-bottom: 1px solid var(--sand); }
    .inner { display: flex; align-items: center; gap: 28px; min-height: 66px; flex-wrap: wrap; }
    .brand { display: flex; align-items: center; gap: 10px; font-family: var(--serif); font-weight: 700; font-size: 1.55rem; color: var(--wine); text-decoration: none !important; }
    .links { display: flex; gap: 6px; list-style: none; margin: 0; padding: 0; flex: 1; }
    .links a { padding: 8px 14px; border-radius: 999px; color: var(--ink); font-weight: 500; }
    .links a:hover { background: var(--sand); text-decoration: none; }
    .links a.active { background: var(--olive-soft); color: var(--olive); }
    .account { display: flex; align-items: center; gap: 10px; }
    .who { display: flex; align-items: center; gap: 8px; font-weight: 500; color: var(--ink); padding: 3px 10px 3px 4px; border-radius: 999px; }
    .who:hover, .who.active { background: var(--sand); text-decoration: none; }
    .role { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em; background: var(--wine); color: #fff; padding: 2px 8px; border-radius: 999px; }
    @media (max-width: 560px) { .name { display: none; } .inner { gap: 12px; } }
  `,
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);

  async logout(): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Log out?',
      message: 'You will need to log in again to see your library.',
      confirmLabel: 'Log out',
      cancelLabel: 'Stay',
    });
    if (ok) this.auth.logout();
  }
}
