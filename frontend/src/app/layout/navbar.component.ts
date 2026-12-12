import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ConfirmService } from '../core/confirm.service';
import { AvatarComponent } from '../shared/avatar.component';
import { LogoComponent } from '../shared/logo.component';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, AvatarComponent, LogoComponent],
  template: `
    <header class="bar">
      <nav class="container inner" aria-label="Main">
        <a routerLink="/" class="brand" aria-label="Curio de Literatura, home">
          <app-logo [size]="40" />
          <span class="word">Curio<small>de Literatura</small></span>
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
    /* the bar ends with a stitched seam, like the spine of a notebook */
    .bar { position: sticky; top: 0; z-index: 50; background: var(--nav-bg); backdrop-filter: blur(8px); border-bottom: 2px dashed color-mix(in srgb, var(--wine) 28%, var(--sand)); }
    .inner { display: flex; align-items: center; gap: 28px; min-height: 66px; flex-wrap: wrap; }
    .brand { display: flex; align-items: center; gap: 11px; text-decoration: none !important; color: var(--wine); }
    .brand app-logo { transition: transform 0.35s cubic-bezier(0.3, 1.6, 0.5, 1); }
    .brand:hover app-logo { transform: rotate(-9deg) scale(1.08); }
    .word { display: grid; font-family: var(--serif); font-weight: 700; font-size: 1.65rem; line-height: 1; letter-spacing: -0.01em; }
    .word small { font-family: var(--sans); font-weight: 500; font-style: italic; font-size: 0.66rem; letter-spacing: 0.16em; text-transform: lowercase; color: var(--muted); margin-top: 3px; }
    .links { display: flex; gap: 8px; list-style: none; margin: 0; padding: 0; flex: 1; }
    /* links are underlined with a "highlighter pen" stroke */
    .links a { position: relative; padding: 8px 12px; color: var(--ink); font-weight: 500; border-radius: 6px; background: linear-gradient(transparent 62%, color-mix(in srgb, var(--gold) 55%, transparent) 62% 90%, transparent 90%) no-repeat 0 100% / 0% 100%; transition: background-size 0.3s ease, color 0.2s; }
    .links a:hover { background-size: 100% 100%; text-decoration: none; }
    .links a.active { background-size: 100% 100%; font-weight: 700; color: var(--wine); }
    .account { display: flex; align-items: center; gap: 10px; }
    .who { display: flex; align-items: center; gap: 8px; font-weight: 500; color: var(--ink); padding: 3px 12px 3px 4px; border-radius: 999px; border: 1.5px solid transparent; }
    .who:hover, .who.active { background: var(--parchment); border-color: var(--sand-dark); text-decoration: none; }
    .role { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em; background: var(--wine); color: #fff; padding: 2px 8px; border-radius: 999px; }
    @media (max-width: 560px) { .name, .word small { display: none; } .inner { gap: 12px; } }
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
