import { Component, computed, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { ThemeService } from '../core/theme.service';

// The strip above every page: a search box (like the Kindle one) and the day / night button.
@Component({
  selector: 'app-topbar',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="top">
      <a routerLink="/" class="mini" aria-label="Curio, home">Curio</a>
      @if (showSearch()) {
      <form class="search" role="search" (submit)="go($event)">
        <label class="sr-only" for="top-search">Search your books</label>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2" /><path d="M16 16l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
        <input id="top-search" type="search" [formControl]="q" placeholder="Search books, authors…" autocomplete="off" />
      </form>
      } @else { <span class="grow"></span> }
      <button type="button" class="mode" [attr.aria-label]="theme.isDark() ? 'Switch to light mode' : 'Switch to dark mode'" (click)="theme.toggle()">
        @if (theme.isDark()) {
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor" /><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></g></svg>
        } @else {
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor" /></svg>
        }
      </button>
    </div>
  `,
  styles: `
    .top { display: flex; align-items: center; gap: 14px; padding: 16px 26px 0; }
    .mini { display: none; font-family: var(--serif); font-size: 1.7rem; color: var(--accent); line-height: 1; }
    .grow { flex: 1; }
    .search { flex: 1; max-width: 520px; display: flex; align-items: center; gap: 10px; padding: 0 16px; height: 42px; border-radius: 999px; background: var(--paper);
      border: 1.5px solid color-mix(in srgb, var(--ink) 25%, transparent); color: var(--muted); margin-left: auto; box-shadow: var(--shadow); }
    .search:focus-within { border-color: var(--accent); }
    input { flex: 1; min-width: 0; border: 0; background: transparent; font: inherit; font-size: 0.92rem; color: var(--ink); outline: none; }
    input::placeholder { color: var(--muted); }
    .mode { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; background: var(--paper); color: var(--accent); border: 1.5px solid color-mix(in srgb, var(--ink) 25%, transparent); box-shadow: var(--shadow); }
    .mode:hover { background: color-mix(in srgb, var(--accent) 12%, var(--paper)); }
    @media (max-width: 960px) { .mini { display: block; } .top { padding: 12px 16px 0; } .search { margin-left: 0; } }
  `,
})
export class TopbarComponent {
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  readonly q = new FormControl('', { nonNullable: true });
  // the login and register pages are about one thing only, so the search box is not shown there
  private readonly url = toSignal(this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url)), { initialValue: this.router.url });
  readonly showSearch = computed(() => !/^\/(login|register)/.test(this.url()));

  go(e: Event): void {
    e.preventDefault();
    const q = this.q.value.trim();
    this.router.navigate(['/'], { queryParams: q ? { q } : {} });
    this.q.setValue('');
  }
}
