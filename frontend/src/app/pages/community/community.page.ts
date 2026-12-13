import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BoardService } from '../../core/board.service';
import { BoardCard } from '../../core/models';
import { BoardCardComponent } from '../../shared/board-card.component';
import { CollectionsFeedComponent } from '../../shared/collections-feed.component';

type Sort = 'newest' | 'liked';

// The Pinterest side of Curio: public boards of every reader, newest or most liked first.
@Component({
  selector: 'app-community-page',
  imports: [FormsModule, RouterLink, BoardCardComponent, CollectionsFeedComponent],
  template: `
    <div class="container page">
      <header class="head">
        <div>
          <h1>Community</h1>
          <p class="lead">Quotes, moodboards and playlists that readers chose to share.</p>
        </div>
        <label class="find">
          <span class="sr-only">Search the {{ tab() === 'boards' ? 'boards by book, author or reader' : 'collections by title or reader' }}</span>
          <input class="input" type="search" [placeholder]="tab() === 'boards' ? 'Search a book, an author or a reader…' : 'Search a collection or a reader…'" [ngModel]="query()" (ngModelChange)="onQuery($event)" maxlength="100" />
        </label>
        <label class="sort">
          <span>Sort by</span>
          <select class="input" [ngModel]="sort()" (ngModelChange)="sort.set($event)">
            <option value="newest">Newest</option>
            <option value="liked">Most liked</option>
          </select>
        </label>
      </header>

      <div class="tabs" role="tablist" aria-label="Community">
        <button type="button" role="tab" class="chip" [class.active]="tab() === 'boards'" [attr.aria-selected]="tab() === 'boards'" (click)="tab.set('boards')">Boards</button>
        <button type="button" role="tab" class="chip" [class.active]="tab() === 'collections'" [attr.aria-selected]="tab() === 'collections'" (click)="tab.set('collections')">Collections</button>
      </div>

      @if (tab() === 'collections') {
        <app-collections-feed [sort]="sort()" [q]="q()" />
      } @else if (loading() && !items().length) {
        <p class="muted" aria-busy="true">Opening the shelves…</p>
      } @else if (failed()) {
        <div class="card state"><h2>Could not load the community</h2><p class="muted">Please try again in a moment.</p></div>
      } @else if (!items().length && q()) {
        <div class="card state">
          <h2>No board for “{{ q() }}” yet</h2>
          <p class="muted">Nobody shared a matching board. Try another title, author or reader, or make the first one!</p>
          <button type="button" class="btn btn-ghost" (click)="onQuery('')">Clear the search</button>
        </div>
      } @else if (!items().length) {
        <div class="card state">
          <h2>No public boards yet</h2>
          <p class="muted">Boards are private until their owner shares them. Read a book, then make its board public.</p>
          <a routerLink="/library" class="btn btn-primary">Go to my library</a>
        </div>
      } @else {
        <p class="muted total" aria-live="polite">{{ total() }} {{ total() === 1 ? 'board' : 'boards' }}@if (q()) { for “{{ q() }}” }</p>
        <div class="mason">
          @for (b of items(); track b.id) { <app-board-card [board]="b" /> }
        </div>
        @if (page() < totalPages()) {
          <div class="more"><button type="button" class="btn btn-ghost" [disabled]="loading()" (click)="more()">{{ loading() ? 'Loading…' : 'Load more' }}</button></div>
        }
      }
    </div>
  `,
  styles: `
    .page { padding-top: 34px; padding-bottom: 60px; }
    .head { display: flex; justify-content: space-between; align-items: end; gap: 18px 24px; flex-wrap: wrap; margin-bottom: 30px; }
    h1 { font-size: clamp(2.8rem, 6vw, 4.6rem); line-height: 1; }
    .lead { margin: 8px 0 0; font-size: 1.02rem; color: var(--muted); max-width: 34em; }
    .find { flex: 1; min-width: 220px; max-width: 420px; }
    .sr-only { position: absolute; left: -999px; }
    .tabs { display: flex; gap: 8px; margin-bottom: 26px; }
    .sort { display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 0.9rem; }
    .sort .input { width: auto; }
    .total { margin: 0 0 18px; font-size: 0.92rem; color: var(--muted); }
    .mason { columns: 4 260px; column-gap: 24px; }
    .mason > * { display: block; break-inside: avoid; margin-bottom: 26px; }
    .more { text-align: center; margin-top: 12px; }
    .state { padding: 44px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
  `,
})
export class CommunityPage {
  private readonly boards = inject(BoardService);

  // /community?q=Book+title opens the community already searching that book (the "Show more" link of the book page)
  readonly qParam = input<string | undefined>(undefined, { alias: 'q' });
  readonly tab = signal<'boards' | 'collections'>('boards');
  readonly sort = signal<Sort>('newest');
  readonly query = signal('');   // what is typed
  readonly q = signal('');       // what is searched (0.4 s after the last key)
  private timer: ReturnType<typeof setTimeout> | undefined;
  readonly items = signal<BoardCard[]>([]);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly failed = signal(false);

  constructor() {
    effect(() => {
      const v = this.qParam();
      if (v !== undefined) untracked(() => { this.query.set(v); this.q.set(v.trim()); });
    });
    // changing the sort starts again from page 1
    effect(() => {
      const sort = this.sort();
      const q = this.q();
      untracked(() => { this.items.set([]); this.page.set(1); this.fetch(sort, 1, q); });
    });
  }

  onQuery(v: string): void {
    this.query.set(v);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.q.set(v.trim()), 400);
  }

  more(): void { this.fetch(this.sort(), this.page() + 1, this.q()); }

  private fetch(sort: Sort, page: number, q: string): void {
    this.loading.set(true);
    this.failed.set(false);
    this.boards.community(sort, page, 12, { q }).subscribe({
      next: (r) => {
        if (sort !== this.sort() || q !== this.q()) return; // the reader changed the sort or the search meanwhile
        this.items.update((l) => (page === 1 ? r.data : [...l, ...r.data]));
        this.page.set(r.page); this.totalPages.set(r.totalPages); this.total.set(r.total); this.loading.set(false);
      },
      error: () => { this.loading.set(false); this.failed.set(true); },
    });
  }
}
