import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ConfirmService } from '../core/confirm.service';
import { ThemeService } from '../core/theme.service';
import { AvatarComponent } from '../shared/avatar.component';
import { LogoComponent } from '../shared/logo.component';

// The inside of the binder's cover, laid out like the Kindle sidebar: a welcome card, then the menu with icons.
@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, AvatarComponent, LogoComponent],
  template: `
    <header class="rail">
      <a routerLink="/" class="brand" aria-label="Curio de Literatura, home">
        <app-logo [size]="44" />
        <span class="word">curio<small>de Literatura</small></span>
      </a>

      @if (auth.user(); as user) {
        <a routerLink="/settings" class="me" aria-label="Profile and settings">
          <app-avatar [username]="user.username" [size]="38" />
          <span class="who"><small>Welcome back</small><strong>{{ user.username }}@if (auth.isAdmin()) { <em>admin</em> }</strong></span>
        </a>
      } @else {
        <div class="guest">
          <a routerLink="/login" class="btn btn-small gl">Log in</a>
          <a routerLink="/register" class="btn btn-small gj">Join Curio</a>
        </div>
      }

      <nav aria-label="Main">
        <ul class="menu">
          <li><a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></svg><span>Discover</span></a></li>
          <li><a routerLink="/community" routerLinkActive="active">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2" /><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><circle cx="17" cy="9" r="2.4" /><path d="M16.5 13.6c2.6 0 4.5 1.6 4.5 4.4" /></svg><span>Community</span></a></li>
          <li><a routerLink="/collections" routerLinkActive="active">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="4.5" height="14" rx="1" /><rect x="10" y="5" width="4.5" height="14" rx="1" /><path d="M16.3 6.2l3.6 1 -3.4 11.8 -3.6-1" /></svg><span>Collections</span></a></li>
          @if (!auth.isLoggedIn()) {
            <li class="gonly"><a routerLink="/login"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6" /><path d="M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5" /></svg><span>Log in</span></a></li>
          }
          @if (auth.isAdmin()) {
            <li><a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6z" /><path d="M9 12l2 2 4-4" /></svg><span>Reports</span></a></li>
            <li><a routerLink="/admin/books" routerLinkActive="active">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H18v14H5.5A1.5 1.5 0 0 0 4 19.5z" /><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H18v-3" /><path d="M9 8h5" /></svg><span>Books</span></a></li>
            <li><a routerLink="/settings" routerLinkActive="active">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6" /><path d="M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5" /></svg><span>Account</span></a></li>
          } @else if (auth.isLoggedIn()) {
            <li><a routerLink="/library" routerLinkActive="active">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H18v14H5.5A1.5 1.5 0 0 0 4 19.5z" /><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H18v-3" /><path d="M9 8h5" /></svg><span>My library</span></a></li>
            <li><a routerLink="/challenge" routerLinkActive="active">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4" /><path d="M6 5h11l-2.5 4L17 13H6" /></svg><span>Challenge</span></a></li>
            <li><a routerLink="/settings" routerLinkActive="active">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6" /><path d="M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5" /></svg><span>Profile</span></a></li>
          }
        </ul>
      </nav>

      <div class="foot">
        <button type="button" class="out mode" (click)="theme.toggle()" [attr.aria-label]="theme.isDark() ? 'Switch to light mode' : 'Switch to dark mode'">
          @if (theme.isDark()) { <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></svg>Light mode }
          @else { <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" /></svg>Dark mode }
        </button>
        @if (auth.isLoggedIn()) {
          <button type="button" class="out" (click)="logout()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H9" /><path d="M15 8l4 4-4 4M19 12H9" /></svg>Log out
          </button>
        }
      </div>
    </header>
  `,
  styles: `
    :host { display: block; align-self: stretch; }
    .rail { position: sticky; top: 16px; display: flex; flex-direction: column; gap: 20px; min-height: calc(100vh - 70px); padding: 18px 8px 10px 12px; color: #f3ead6; }
    .brand { display: flex; align-items: center; gap: 12px; padding: 0 6px; text-decoration: none !important; color: #f3ead6; }
    .word { display: grid; font-family: var(--logo); font-size: 2.2rem; font-weight: 400; line-height: 0.95; letter-spacing: 0.01em; }
    .word small { font-family: var(--sans); font-size: 0.72rem; font-weight: 500; letter-spacing: 0.04em; color: #d9cdb2; margin-top: 4px; }

    /* who is logged in: one slim line, no card */
    .me { display: flex; align-items: center; gap: 11px; padding: 10px 8px; border-top: 1.5px dashed var(--stitch); border-bottom: 1.5px dashed var(--stitch); color: #f3ead6; text-decoration: none !important; }
    .me:hover { background: rgba(255, 240, 210, 0.07); }
    .who { display: grid; line-height: 1.15; min-width: 0; }
    .who small { font-size: 0.72rem; color: #d9cdb2; }
    .who strong { font-family: var(--serif); font-size: 1.1rem; font-weight: 560; overflow-wrap: anywhere; }
    .who em { margin-left: 6px; font-style: normal; font-family: var(--sans); font-size: 0.62rem; background: #efe6d0; color: #3a281e; padding: 1px 6px; border-radius: 999px; vertical-align: middle; }
    .guest { display: flex; gap: 8px; padding: 10px 0; border-top: 1.5px dashed var(--stitch); border-bottom: 1.5px dashed var(--stitch); }
    .gl { background: transparent; border-color: rgba(243, 234, 214, 0.6); color: #f3ead6; flex: 1; }
    .gj { background: #efe6d0; color: #3a281e; flex: 1.3; }

    .gonly { display: none; }
    .menu { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
    .menu a { position: relative; display: flex; align-items: center; gap: 14px; padding: 11px 16px; border-radius: 14px; color: #f3ead6; font-weight: 500; transition: background 0.15s; }
    .menu a:hover { background: rgba(255, 240, 210, 0.1); text-decoration: none; }
    svg { width: 22px; height: 22px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    /* the page you are on: a cream tab with a ribbon bookmark on its edge */
    .menu a.active { background: #f1f1e4; color: #3a281e; font-weight: 700; box-shadow: 0 6px 12px -6px rgba(0, 0, 0, 0.6); }
    .menu a.active::after { content: ''; position: absolute; right: 14px; top: -3px; width: 12px; height: 22px; background: var(--burgundy, #7d3140); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%); }

    .foot { margin-top: auto; display: grid; gap: 12px; justify-items: center; text-align: center; padding-bottom: 8px; }
    .out { display: flex; align-items: center; gap: 12px; width: 100%; padding: 11px 16px; border-radius: 14px; background: transparent; border: 1.5px dashed var(--stitch); color: #f3ead6; font-weight: 500; }
    .out:hover { background: rgba(255, 240, 210, 0.1); }
    
    /* small screens: the cover turns into a slim bar with icons only */
    @media (max-width: 960px) {
      .rail { position: static; flex-direction: row; align-items: center; justify-content: space-between; gap: 8px; min-height: 0; padding: 8px 12px; background: var(--leather-bg); }
      .brand, .me, .guest { display: none; }
      .out.mode { padding: 9px 12px; font-size: 0; gap: 0; }
      nav { flex: 1; }
      .menu { display: flex; justify-content: center; gap: 2px; }
      .menu a { padding: 9px 12px; }
      .menu a span { display: none; }
      .menu a.active::after { display: none; }
      .gonly { display: block; }
      .foot { margin: 0; padding: 0; display: flex; gap: 2px; }
      .out { padding: 9px 12px; border: 0; font-size: 0; gap: 0; width: auto; }
    }
  `,
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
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
