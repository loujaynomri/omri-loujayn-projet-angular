import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { apiErrorMessages } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { BookService } from '../../core/book.service';
import { CollectionService } from '../../core/collection.service';
import { ConfirmService } from '../../core/confirm.service';
import { BookSummary, CollectionBook, CollectionDetail } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { CollectionFormComponent } from '../../shared/collection-form.component';
import { CoverComponent } from '../../shared/cover.component';
import { LikeButtonComponent } from '../../shared/like-button.component';
import { ReportButtonComponent } from '../../shared/report-button.component';

type Status = 'loading' | 'ok' | 'notfound' | 'error';

// One collection: its books in order. The owner edits it, fills it, reorders it and can delete it.
@Component({
  selector: 'app-collection-detail-page',
  imports: [RouterLink, ReactiveFormsModule, AvatarComponent, CoverComponent, LikeButtonComponent, CollectionFormComponent, ReportButtonComponent],
  template: `
    <div class="container page">
      @switch (status()) {
        @case ('loading') { <p class="muted" aria-busy="true">Opening the collection…</p> }
        @case ('notfound') {
          <div class="card state">
            <h1>We could not find this collection</h1>
            <p class="muted">It may have been deleted, or its owner made it private.</p>
            <a routerLink="/collections" class="btn btn-primary">Back to the collections</a>
          </div>
        }
        @case ('error') {
          <div class="card state"><h1>Something went wrong</h1><p class="muted">We could not load this collection. Please try again.</p><a routerLink="/collections" class="btn btn-ghost">Back to the collections</a></div>
        }
        @case ('ok') {
          @if (collection(); as c) {
            <nav class="crumbs" aria-label="Breadcrumb"><a routerLink="/collections">Collections</a> <span aria-hidden="true">/</span> <span>{{ c.title }}</span></nav>

            <header class="card hero taped">
              @if (editing()) {
                <div class="editbox">
                  <h2>Edit this collection</h2>
                  <app-collection-form [collection]="c" (saved)="onSaved($event)" (cancelled)="editing.set(false)" />
                </div>
              } @else {
                <div class="art" aria-hidden="true">
                  @if (c.coverUrl) {
                    <img class="pic" [src]="c.coverUrl" alt="" referrerpolicy="no-referrer" />
                  } @else if (c.covers.length) {
                    <div class="fan">
                      @for (b of c.covers; track b.id; let i = $index) {
                        <span class="fc" [style.--r]="rot[i]" [style.--y]="lift[i]" [style.z-index]="i"><app-cover [url]="b.coverUrl" [title]="b.title" /></span>
                      }
                    </div>
                  } @else { <p class="none">No books yet</p> }
                </div>
                <div class="info">
                  <p class="eyebrow">Collection @if (c.visibility === 'private') { <span class="chip priv">Private · only you can see it</span> }</p>
                  <h1>{{ c.title }}</h1>
                  @if (c.description) { <p class="desc">{{ c.description }}</p> }
                  <p class="by">
                    <a [routerLink]="['/profile', c.owner.username]" class="who"><app-avatar [username]="c.owner.username" [size]="30" /> {{ c.owner.username }}</a>
                    <span class="muted">· {{ c.bookCount }} {{ c.bookCount === 1 ? 'book' : 'books' }}</span>
                  </p>
                  <div class="actions">
                    @if (c.visibility === 'public') { <app-like-button kind="collection" [boardId]="c.id" [startLiked]="c.likedByMe" [startCount]="c.likeCount" /> }
                    @if (c.isOwner) {
                      <button type="button" class="btn btn-ghost btn-small" (click)="editing.set(true)">Edit</button>
                    }
                    <app-report-button targetType="collection" [targetId]="c.id" what="collection" [mine]="c.isOwner" />
                    @if (c.isOwner || auth.isAdmin()) {
                      <button type="button" class="link-danger" [disabled]="busy()" (click)="remove(c)">{{ auth.isAdmin() ? 'Remove collection (moderation)' : 'Delete collection' }}</button>
                    }
                  </div>
                </div>
              }
            </header>

            @if (c.isOwner) {
              <section class="card add" aria-label="Add books">
                <div class="addhead">
                  <h2>Add books</h2>
                  <button type="button" class="btn btn-ghost btn-small" [attr.aria-expanded]="adding()" (click)="adding.set(!adding())">{{ adding() ? 'Close' : 'Search the catalogue' }}</button>
                </div>
                @if (adding() || !c.books.length) {
                  <label class="sr-only" for="col-search">Search a book to add</label>
                  <input id="col-search" class="input" type="search" [formControl]="search" maxlength="100" placeholder="Type a title or an author…" />
                  @if (searching()) { <p class="muted small" aria-busy="true">Searching…</p> }
                  @else if (searched() && !results().length) { <p class="muted small">No book found. Try another title or author.</p> }
                  @if (results().length) {
                    <ul class="results">
                      @for (b of results(); track b.id) {
                        <li>
                          <span class="mini"><app-cover [url]="b.coverUrl" [title]="b.title" /></span>
                          <span class="rt"><strong>{{ b.title }}</strong><span class="muted small">{{ b.author.name }}@if (b.publicationYear) { · {{ b.publicationYear }} }</span></span>
                          @if (inCollection().has(b.id)) { <span class="chip done">Added ✓</span> }
                          @else { <button type="button" class="btn btn-primary btn-small" [disabled]="busy()" (click)="add(b)">Add</button> }
                        </li>
                      }
                    </ul>
                  }
                  @for (m of errors(); track m) { <p class="error-text">{{ m }}</p> }
                }
              </section>
            }

            @if (!c.books.length) {
              <div class="card state">
                <h2>Nothing on this shelf yet</h2>
                <p class="muted">@if (c.isOwner) { Search a book above to add your first one. } @else { This collection has no book yet. }</p>
              </div>
            } @else {
              <ol class="books" aria-label="Books of this collection">
                @for (b of c.books; track b.id; let i = $index; let first = $first; let last = $last) {
                  <li class="bk">
                    <span class="no" aria-hidden="true">{{ i + 1 }}</span>
                    <a [routerLink]="['/books', b.id]" class="cv" [attr.aria-label]="b.title + ' by ' + b.author.name"><app-cover [url]="b.coverUrl" [title]="b.title" /></a>
                    <a [routerLink]="['/books', b.id]" class="t">{{ b.title }}</a>
                    <a [routerLink]="['/authors', b.author.name]" class="a">{{ b.author.name }}</a>
                    @if (c.isOwner) {
                      <span class="ctl">
                        <button type="button" [disabled]="first || busy()" (click)="move(b, -1)" [attr.aria-label]="'Move ' + b.title + ' earlier'">←</button>
                        <button type="button" [disabled]="last || busy()" (click)="move(b, 1)" [attr.aria-label]="'Move ' + b.title + ' later'">→</button>
                        <button type="button" class="x" [disabled]="busy()" (click)="removeBook(b)" [attr.aria-label]="'Remove ' + b.title + ' from this collection'">✕</button>
                      </span>
                    }
                  </li>
                }
              </ol>
              <div class="plank" aria-hidden="true"></div>
            }
          }
        }
      }
    </div>
  `,
  styles: `
    .page { padding-top: 26px; padding-bottom: 60px; }
    .crumbs { font-size: 0.9rem; margin-bottom: 22px; color: var(--muted); }
    .state { padding: 44px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
    .hero { display: grid; grid-template-columns: minmax(220px, 300px) minmax(0, 1fr); gap: 30px; padding: 30px 28px 26px; margin-bottom: 26px; }
    .art { display: grid; place-items: center; background: var(--sand); border-radius: 4px; min-height: 200px; overflow: hidden; }
    .pic { width: 100%; max-height: 280px; object-fit: cover; }
    .fan { display: flex; justify-content: center; align-items: flex-end; padding: 34px 14px 24px; }
    .fc { width: 84px; margin-left: -26px; transform: translateY(var(--y, 0)) rotate(var(--r, 0deg)); }
    .fc:first-child { margin-left: 0; }
    .none { margin: 0; font-family: var(--serif); font-style: italic; color: var(--muted); }
    .info { display: grid; gap: 10px; align-content: start; min-width: 0; }
    .eyebrow { margin: 0; font-size: 0.85rem; font-weight: 600; color: var(--accent); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .priv { font-size: 0.74rem; padding: 1px 10px; }
    h1 { font-size: clamp(2.2rem, 5vw, 3.4rem); line-height: 1.02; overflow-wrap: anywhere; }
    .desc { font-family: var(--serif); font-size: 1.15rem; line-height: 1.4; white-space: pre-line; max-width: 36em; }
    .by { margin: 0; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .who { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; color: var(--ink); }
    .who:hover { color: var(--accent); }
    .actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 4px; }
    .link-danger { background: none; border: 0; color: var(--danger); font-size: 0.86rem; text-decoration: underline; padding: 4px; }
    .editbox { grid-column: 1 / -1; max-width: 46em; }
    .editbox h2 { font-size: 1.5rem; margin-bottom: 12px; }
    .add { padding: 20px 22px; display: grid; gap: 12px; margin-bottom: 30px; border-left: 5px solid var(--olive); }
    .addhead { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .addhead h2 { font-size: 1.35rem; }
    .small { font-size: 0.86rem; margin: 0; }
    .results { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
    .results li { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 6px 4px; border-bottom: 1px dashed var(--sand-dark); }
    .mini { width: 44px; }
    .rt { display: grid; min-width: 0; }
    .rt strong { overflow-wrap: anywhere; }
    .done { background: var(--olive-soft); color: var(--olive); cursor: default; }
    /* the books, in order, standing on a wooden plank */
    .books { list-style: none; margin: 0; padding: 14px 6px 6px; display: grid; grid-template-columns: repeat(auto-fill, minmax(138px, 1fr)); gap: 30px 20px; align-items: start; }
    .bk { position: relative; display: grid; gap: 4px; align-content: start; }
    .no { position: absolute; z-index: 3; top: -10px; left: 8px; min-width: 22px; padding: 4px 6px 12px; text-align: center; background: var(--ribbon); color: #fff; font-size: 0.74rem; font-weight: 700; clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%); }
    .cv { display: block; transition: transform 0.2s; }
    .cv:hover { transform: translateY(-5px) rotate(-1.5deg); }
    .t { font-weight: 600; font-size: 0.9rem; line-height: 1.2; color: var(--ink); overflow-wrap: anywhere; }
    .t:hover { text-decoration: underline; }
    .a { font-size: 0.8rem; color: var(--muted); }
    .ctl { display: flex; gap: 6px; margin-top: 4px; }
    .ctl button { flex: 1; background: var(--paper); border: 1.5px solid var(--sand-dark); border-radius: 6px; padding: 3px 0; color: var(--ink); font-size: 0.9rem; }
    .ctl button:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }
    .ctl button:disabled { opacity: 0.4; cursor: not-allowed; }
    .ctl .x:hover:not(:disabled) { border-color: var(--danger); color: var(--danger); }
    .plank { height: 14px; margin: 0 -4px; border-radius: 3px; background: linear-gradient(#8a6a4e, #5f4530); box-shadow: 0 8px 14px -6px rgba(30, 20, 10, 0.5); }
    @media (max-width: 760px) { .hero { grid-template-columns: 1fr; } }
  `,
})
export class CollectionDetailPage {
  readonly id = input.required<string>();   // route parameter /collections/:id

  readonly auth = inject(AuthService);
  private readonly api = inject(CollectionService);
  private readonly books = inject(BookService);
  private readonly confirm = inject(ConfirmService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);

  readonly status = signal<Status>('loading');
  readonly collection = signal<CollectionDetail | null>(null);
  readonly editing = signal(false);
  readonly adding = signal(false);
  readonly busy = signal(false);
  readonly errors = signal<string[]>([]);
  protected readonly rot = ['-8deg', '-3deg', '3deg', '8deg'];
  protected readonly lift = ['8px', '0px', '3px', '10px'];

  // add books: search the catalogue
  readonly search = new FormControl('', { nonNullable: true });
  readonly results = signal<BookSummary[]>([]);
  readonly searching = signal(false);
  readonly searched = signal(false);
  readonly inCollection = computed(() => new Set((this.collection()?.books ?? []).map((b) => b.id)));

  constructor() {
    effect(() => {
      const id = Number(this.id());
      untracked(() => this.load(id));
    });
    this.search.valueChanges.pipe(
      debounceTime(350), distinctUntilChanged(),
      switchMap((q) => {
        const term = q.trim();
        if (term.length < 2) { this.searching.set(false); this.searched.set(false); return of(null); }
        this.searching.set(true);
        return this.books.list({ q: term, limit: 6 }).pipe(catchError(() => of(null)));
      }),
      takeUntilDestroyed(),
    ).subscribe((page) => { this.searching.set(false); this.results.set(page?.data ?? []); this.searched.set(page !== null); });
  }

  private load(id: number): void {
    this.status.set('loading'); this.collection.set(null); this.editing.set(false); this.results.set([]); this.search.setValue('', { emitEvent: false });
    this.api.get(id).subscribe({
      next: (c) => { this.setCollection(c); this.status.set('ok'); },
      error: (e) => this.status.set(e?.status === 404 || e?.status === 400 ? 'notfound' : 'error'),
    });
  }

  private setCollection(c: CollectionDetail): void {
    this.collection.set(c);
    this.title.setTitle(`${c.title} · Curio`);
  }

  onSaved(c: CollectionDetail): void { this.setCollection(c); this.editing.set(false); }

  add(b: BookSummary): void {
    const c = this.collection(); if (!c) return;
    this.busy.set(true); this.errors.set([]);
    this.api.addBook(c.id, b.id).subscribe({
      next: (r) => { this.busy.set(false); this.setCollection(r); this.toasts.show(`“${b.title}” added.`, 'success'); },
      error: (e) => { this.busy.set(false); this.errors.set(apiErrorMessages(e)); },
    });
  }

  async removeBook(b: CollectionBook): Promise<void> {
    const c = this.collection(); if (!c) return;
    const ok = await this.confirm.ask({ title: 'Remove this book?', message: `“${b.title}” will leave this collection. It stays in the catalogue and in your library.`, confirmLabel: 'Remove', danger: true });
    if (!ok) return;
    this.busy.set(true);
    this.api.removeBook(c.id, b.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.collection.update((x) => (x ? { ...x, books: x.books.filter((k) => k.id !== b.id), bookCount: x.bookCount - 1, covers: x.covers.filter((k) => k.id !== b.id) } : x));
        this.toasts.show('Book removed.', 'success');
      },
      error: (e) => { this.busy.set(false); this.toasts.show(apiErrorMessages(e)[0], 'error'); },
    });
  }

  // swap a book with its neighbour; the API saves the full new order and answers with the collection
  move(b: CollectionBook, step: -1 | 1): void {
    const c = this.collection(); if (!c) return;
    const ids = c.books.map((k) => k.id);
    const from = ids.indexOf(b.id); const to = from + step;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    this.busy.set(true);
    this.api.reorder(c.id, ids).subscribe({
      next: (r) => { this.busy.set(false); this.setCollection(r); },
      error: (e) => { this.busy.set(false); this.toasts.show(apiErrorMessages(e)[0], 'error'); },
    });
  }

  async remove(c: CollectionDetail): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Delete this collection?', message: `“${c.title}” and its likes will be deleted for good. The books themselves stay in the catalogue.`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    this.busy.set(true);
    this.api.delete(c.id).subscribe({
      next: () => { this.toasts.show('Collection deleted.', 'success'); this.router.navigate(['/collections'], { queryParams: this.auth.isAdmin() ? {} : { tab: 'mine' } }); },
      error: (e) => { this.busy.set(false); this.toasts.show(apiErrorMessages(e)[0], 'error'); },
    });
  }
}
