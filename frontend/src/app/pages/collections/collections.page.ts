import { Component, effect, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CollectionService } from '../../core/collection.service';
import { CollectionCard, CollectionDetail } from '../../core/models';
import { CollectionCardComponent } from '../../shared/collection-card.component';
import { CollectionFormComponent } from '../../shared/collection-form.component';
import { CollectionsFeedComponent } from '../../shared/collections-feed.component';

type Tab = 'browse' | 'mine';

// Themed lists of books: browse the public ones, or look after your own.
@Component({
  selector: 'app-collections-page',
  imports: [FormsModule, RouterLink, CollectionCardComponent, CollectionFormComponent, CollectionsFeedComponent],
  template: `
    <div class="container page">
      <header class="head">
        <div>
          <h1>Collections</h1>
          <p class="lead">Books for autumn, dark academia, books that feel like home… lists curated by readers.</p>
        </div>
        @if (tab() === 'browse') {
          <label class="find">
            <span class="sr-only">Search the collections by title or reader</span>
            <input class="input" type="search" placeholder="Search a collection or a reader…" [ngModel]="query()" (ngModelChange)="onQuery($event)" maxlength="100" />
          </label>
          <label class="sort">
            <span>Sort by</span>
            <select class="input" [ngModel]="sort()" (ngModelChange)="sort.set($event)">
              <option value="newest">Newest</option>
              <option value="liked">Most liked</option>
            </select>
          </label>
        }
      </header>

      <div class="tabs" role="tablist" aria-label="Collections">
        <button type="button" role="tab" class="chip" [class.active]="tab() === 'browse'" [attr.aria-selected]="tab() === 'browse'" (click)="tab.set('browse')">Browse</button>
        @if (!auth.isAdmin()) { <button type="button" role="tab" class="chip" [class.active]="tab() === 'mine'" [attr.aria-selected]="tab() === 'mine'" (click)="tab.set('mine')">My collections</button> }
      </div>

      @if (tab() === 'browse') {
        <app-collections-feed [sort]="sort()" [q]="q()" />
      } @else if (!auth.isLoggedIn()) {
        <div class="card state">
          <h2>Make your own collections</h2>
          <p class="muted">Log in to gather your favourite books into themed lists and share them.</p>
          <a routerLink="/login" [queryParams]="{ returnUrl: '/collections?tab=mine' }" class="btn btn-primary">Log in</a>
        </div>
      } @else {
        <div class="bar">
          <p class="muted">{{ mine().length }} {{ mine().length === 1 ? 'collection' : 'collections' }}</p>
          @if (!creating()) { <button type="button" class="btn btn-primary btn-small" (click)="creating.set(true)">+ New collection</button> }
        </div>
        @if (creating()) {
          <section class="card newbox taped tape-left" aria-label="New collection">
            <h2>New collection</h2>
            <app-collection-form (saved)="created($event)" (cancelled)="creating.set(false)" />
          </section>
        }
        @if (loadingMine() && !mine().length) {
          <p class="muted" aria-busy="true">Opening your shelves…</p>
        } @else if (failedMine()) {
          <div class="card state"><h2>Could not load your collections</h2><p class="muted">Please try again in a moment.</p></div>
        } @else if (!mine().length && !creating()) {
          <div class="card state">
            <h2>No collection yet</h2>
            <p class="muted">Start with a theme you love, then add books from any book page or from here.</p>
            <button type="button" class="btn btn-primary" (click)="creating.set(true)">Create my first collection</button>
          </div>
        } @else {
          <div class="grid">@for (c of mine(); track c.id) { <app-collection-card [collection]="c" /> }</div>
        }
      }
    </div>
  `,
  styles: `
    .page { padding-top: 34px; padding-bottom: 60px; }
    .head { display: flex; justify-content: space-between; align-items: end; gap: 18px 24px; flex-wrap: wrap; margin-bottom: 22px; }
    h1 { font-size: clamp(2.8rem, 6vw, 4.6rem); line-height: 1; }
    .lead { margin: 8px 0 0; font-size: 1.02rem; color: var(--muted); max-width: 36em; }
    .find { flex: 1; min-width: 220px; max-width: 380px; }
    .sort { display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 0.9rem; }
    .sort .input { width: auto; }
    .tabs { display: flex; gap: 8px; margin-bottom: 26px; }
    .bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
    .bar p { margin: 0; }
    .newbox { padding: 26px 24px 22px; margin-bottom: 30px; max-width: 46em; }
    .newbox h2 { font-size: 1.5rem; margin-bottom: 12px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 30px 24px; align-items: start; }
    .state { padding: 44px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
  `,
})
export class CollectionsPage {
  // /collections?tab=mine opens the reader's own collections
  readonly tabParam = input<string | undefined>(undefined, { alias: 'tab' });
  readonly tab = linkedSignal<Tab>(() => (this.tabParam() === 'mine' && !this.auth.isAdmin() ? 'mine' : 'browse'));

  readonly auth = inject(AuthService);
  private readonly api = inject(CollectionService);
  private readonly router = inject(Router);

  readonly sort = signal<'newest' | 'liked'>('newest');
  readonly query = signal('');   // what is typed
  readonly q = signal('');       // what is searched (0.4 s after the last key)
  private timer: ReturnType<typeof setTimeout> | undefined;

  readonly mine = signal<CollectionCard[]>([]);
  readonly loadingMine = signal(false);
  readonly failedMine = signal(false);
  readonly creating = signal(false);

  constructor() {
    // load my collections when the "mine" tab is open and somebody is logged in
    effect(() => {
      if (this.tab() === 'mine' && this.auth.isLoggedIn()) untracked(() => this.loadMine());
    });
  }

  onQuery(v: string): void {
    this.query.set(v);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.q.set(v.trim()), 400);
  }

  private loadMine(): void {
    this.loadingMine.set(true); this.failedMine.set(false);
    this.api.mine().subscribe({
      next: (l) => { this.mine.set(l); this.loadingMine.set(false); },
      error: () => { this.loadingMine.set(false); this.failedMine.set(true); },
    });
  }

  // a new collection is empty: go straight to its page, where books are added
  created(c: CollectionDetail): void { this.creating.set(false); this.router.navigate(['/collections', c.id]); }
}
