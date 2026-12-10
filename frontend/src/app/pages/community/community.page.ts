import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BoardService } from '../../core/board.service';
import { BoardCard } from '../../core/models';
import { BoardCardComponent } from '../../shared/board-card.component';

type Sort = 'newest' | 'liked';

// The Pinterest side of Curio: public boards of every reader, newest or most liked first.
@Component({
  selector: 'app-community-page',
  imports: [FormsModule, RouterLink, BoardCardComponent],
  template: `
    <div class="container page">
      <header class="head">
        <div>
          <p class="eyebrow">Other readers' scrapbooks</p>
          <h1>Community</h1>
          <p class="muted lead">Quotes, moodboards and playlists that readers chose to share.</p>
        </div>
        <label class="sort">
          <span>Sort by</span>
          <select class="input" [ngModel]="sort()" (ngModelChange)="sort.set($event)">
            <option value="newest">Newest</option>
            <option value="liked">Most liked</option>
          </select>
        </label>
      </header>

      @if (loading() && !items().length) {
        <p class="muted" aria-busy="true">Opening the shelves…</p>
      } @else if (failed()) {
        <div class="card state"><h2>Could not load the community</h2><p class="muted">Please try again in a moment.</p></div>
      } @else if (!items().length) {
        <div class="card state">
          <h2>No public boards yet</h2>
          <p class="muted">Boards are private until their owner shares them. Read a book, then make its board public.</p>
          <a routerLink="/library" class="btn btn-primary">Go to my library</a>
        </div>
      } @else {
        <p class="muted total" aria-live="polite">{{ total() }} {{ total() === 1 ? 'board' : 'boards' }}</p>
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
    .page { padding-top: 28px; padding-bottom: 60px; }
    .head { display: flex; justify-content: space-between; align-items: end; gap: 16px; flex-wrap: wrap; margin-bottom: 22px; }
    h1 { font-size: clamp(2rem, 4vw, 2.8rem); }
    .lead { margin: 4px 0 0; }
    .sort { display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 0.9rem; }
    .sort .input { width: auto; }
    .total { margin: 0 0 14px; font-size: 0.9rem; }
    .mason { columns: 4 260px; column-gap: 20px; }
    .mason > * { display: block; break-inside: avoid; margin-bottom: 20px; }
    .more { text-align: center; margin-top: 12px; }
    .state { padding: 44px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
  `,
})
export class CommunityPage {
  private readonly boards = inject(BoardService);

  readonly sort = signal<Sort>('newest');
  readonly items = signal<BoardCard[]>([]);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly failed = signal(false);

  constructor() {
    // changing the sort starts again from page 1
    effect(() => {
      const sort = this.sort();
      untracked(() => { this.items.set([]); this.page.set(1); this.fetch(sort, 1); });
    });
  }

  more(): void { this.fetch(this.sort(), this.page() + 1); }

  private fetch(sort: Sort, page: number): void {
    this.loading.set(true);
    this.failed.set(false);
    this.boards.community(sort, page).subscribe({
      next: (r) => {
        if (sort !== this.sort()) return; // the reader changed the sort meanwhile
        this.items.update((l) => (page === 1 ? r.data : [...l, ...r.data]));
        this.page.set(r.page); this.totalPages.set(r.totalPages); this.total.set(r.total); this.loading.set(false);
      },
      error: () => { this.loading.set(false); this.failed.set(true); },
    });
  }
}
