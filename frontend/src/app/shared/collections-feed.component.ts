import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { CollectionService } from '../core/collection.service';
import { CollectionCard } from '../core/models';
import { CollectionCardComponent } from './collection-card.component';

// The public collections as a grid with "Load more". Used by the Collections page and by the Community page.
// The parent decides the sort and the search; this component fetches and shows.
@Component({
  selector: 'app-collections-feed',
  imports: [CollectionCardComponent],
  template: `
    @if (loading() && !items().length) {
      <p class="muted" aria-busy="true">Opening the shelves…</p>
    } @else if (failed()) {
      <div class="card state"><h2>Could not load the collections</h2><p class="muted">Please try again in a moment.</p></div>
    } @else if (!items().length) {
      <div class="card state">
        @if (q()) {
          <h2>No collection for “{{ q() }}” yet</h2>
          <p class="muted">Try another title or reader.</p>
        } @else {
          <h2>No public collections yet</h2>
          <p class="muted">Collections appear here once their owner makes them public and adds a first book.</p>
        }
      </div>
    } @else {
      <p class="muted total" aria-live="polite">{{ total() }} {{ total() === 1 ? 'collection' : 'collections' }}@if (q()) { for “{{ q() }}” }</p>
      <div class="grid">
        @for (c of items(); track c.id) { <app-collection-card [collection]="c" /> }
      </div>
      @if (page() < totalPages()) {
        <div class="more"><button type="button" class="btn btn-ghost" [disabled]="loading()" (click)="more()">{{ loading() ? 'Loading…' : 'Load more' }}</button></div>
      }
    }
  `,
  styles: `
    .total { margin: 0 0 18px; font-size: 0.92rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 30px 24px; align-items: start; }
    .more { text-align: center; margin-top: 22px; }
    .state { padding: 44px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
  `,
})
export class CollectionsFeedComponent {
  readonly sort = input<'newest' | 'liked'>('newest');
  readonly q = input('');

  private readonly api = inject(CollectionService);
  readonly items = signal<CollectionCard[]>([]);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly failed = signal(false);

  constructor() {
    // a new sort or a new search starts again from page 1
    effect(() => {
      const sort = this.sort();
      const q = this.q();
      untracked(() => { this.items.set([]); this.page.set(1); this.fetch(sort, 1, q); });
    });
  }

  more(): void { this.fetch(this.sort(), this.page() + 1, this.q()); }

  private fetch(sort: 'newest' | 'liked', page: number, q: string): void {
    this.loading.set(true);
    this.failed.set(false);
    this.api.list(sort, page, 12, q).subscribe({
      next: (r) => {
        if (sort !== this.sort() || q !== this.q()) return; // the reader changed the sort or the search meanwhile
        this.items.update((l) => (page === 1 ? r.data : [...l, ...r.data]));
        this.page.set(r.page); this.totalPages.set(r.totalPages); this.total.set(r.total); this.loading.set(false);
      },
      error: () => { this.loading.set(false); this.failed.set(true); },
    });
  }
}
