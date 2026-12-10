import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LibraryService } from '../../core/library.service';
import { LibraryCardComponent } from '../../shared/library-card.component';
import { MONTH_FILES, MONTH_NAMES, emptyLine, groupByMonth, readDate } from '../../shared/month-folders';

// /library/read/2026/3  ->  the books read in March 2026 (the page a month folder opens)
@Component({
  selector: 'app-library-month-page',
  imports: [RouterLink, LibraryCardComponent],
  template: `
    <div class="container page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a routerLink="/library" [queryParams]="{ year: y() }">My library</a> <span aria-hidden="true">/</span> <span>Read in {{ y() }}</span>
      </nav>

      @if (!valid()) {
        <div class="card state"><h1>That month does not exist</h1><a routerLink="/library" class="btn btn-ghost">Back to my library</a></div>
      } @else {
        <header class="head">
          <img [src]="'/folders/' + files[m() - 1] + '.png'" alt="" width="150" />
          <div>
            <p class="eyebrow">Books read in</p>
            <h1>{{ names[m() - 1] }} {{ y() }}</h1>
            @if (library.loaded()) { <p class="muted">{{ books().length }} {{ books().length === 1 ? 'book' : 'books' }}</p> }
          </div>
          <a routerLink="/library" [queryParams]="{ year: y() }" class="btn btn-ghost btn-small back">← All months</a>
        </header>

        @if (!library.loaded()) {
          <p class="muted" aria-busy="true">Loading…</p>
        } @else if (books().length) {
          <div class="grid" role="list">
            @for (e of books(); track e.id) { <app-library-card [entry]="e" /> }
          </div>
        } @else {
          <div class="card state">
            <svg viewBox="0 0 48 48" width="64" height="64" aria-hidden="true">
              <circle cx="24" cy="24" r="20" fill="#fff6e0" stroke="#2b2024" stroke-width="2" />
              <circle cx="17" cy="20" r="2.4" fill="#2b2024" /><circle cx="31" cy="20" r="2.4" fill="#2b2024" />
              <path d="M16 34 Q24 27 32 34" fill="none" stroke="#2b2024" stroke-width="2.2" stroke-linecap="round" />
              <path d="M34 25 q3 4 0 6 q-3 -2 0 -6z" fill="#7cc4e8" />
            </svg>
            <h2>No books this month</h2>
            <p class="muted">{{ line() }}</p>
            <a routerLink="/library" [queryParams]="{ year: y() }" class="btn btn-ghost btn-small">Back to the folders</a>
          </div>
        }
      }
    </div>
  `,
  styles: `
    .page { padding-top: 24px; padding-bottom: 60px; }
    .crumbs { font-size: 0.9rem; color: var(--muted); margin-bottom: 18px; display: flex; gap: 8px; }
    .head { display: flex; align-items: center; gap: 22px; margin-bottom: 28px; flex-wrap: wrap; }
    .head img { filter: drop-shadow(0 6px 8px rgba(43, 32, 36, 0.2)); height: auto; }
    h1 { font-size: clamp(2rem, 4vw, 2.8rem); }
    .head p { margin: 2px 0 0; }
    .back { margin-left: auto; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 18px; }
    .state { padding: 44px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
    @media (max-width: 480px) { .grid { grid-template-columns: 1fr; } }
  `,
})
export class LibraryMonthPage {
  readonly library = inject(LibraryService);
  readonly year = input.required<string>();   // route parameters
  readonly month = input.required<string>();
  readonly names = MONTH_NAMES;
  readonly files = MONTH_FILES;

  readonly y = computed(() => Number(this.year()));
  readonly m = computed(() => Number(this.month()));
  readonly valid = computed(() => Number.isInteger(this.y()) && this.y() >= 1800 && this.y() <= 2200 && Number.isInteger(this.m()) && this.m() >= 1 && this.m() <= 12);
  // latest finish date first
  readonly books = computed(() => [...(this.valid() ? groupByMonth(this.library.read(), this.y())[this.m() - 1].books : [])].sort((a, b) => readDate(b).localeCompare(readDate(a))));
  readonly line = computed(() => emptyLine(this.m()));

  constructor() { this.library.ensureLoaded(); }
}
