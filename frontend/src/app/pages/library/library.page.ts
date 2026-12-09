import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ConfirmService } from '../../core/confirm.service';
import { LibraryService } from '../../core/library.service';
import { LibraryEntry, Shelf } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CoverComponent } from '../../shared/cover.component';
import { EntryEditorComponent } from '../../shared/entry-editor.component';
import { MONTH_FILES, MONTH_NAMES, groupByMonth, latestMonthWithBooks, yearsOf } from '../../shared/month-folders';
import { ReadingStatusPipe } from '../../shared/pipes';
import { todayLocal } from '../../shared/validators';

type SortKey = 'added' | 'title' | 'author' | 'rating' | 'finished';

// One line per month, shown when a folder is empty
const EMPTY_LINES = [
  'January slept in. No pages turned.',
  'Not a single book in February. The shelf is pretending it did not notice.',
  'March came and went without a chapter.',
  'April showers, but no bookish ones.',
  'May is quiet. The bookmarks are lonely.',
  'June is empty. Even the sun is waiting for a story.',
  'July: zero books, maximum beach (or so we hope).',
  'August left the library untouched.',
  'September is blank. The new term ate the reading time.',
  'October has no books, only spooky silence.',
  'November is empty. Cosy blanket, no book yet.',
  'December is bare. Maybe a book is under the tree?',
];

@Component({
  selector: 'app-library-page',
  imports: [FormsModule, RouterLink, NgTemplateOutlet, CoverComponent, EntryEditorComponent, ReadingStatusPipe],
  template: `
    <div class="container page">
      <header class="head">
        <div><p class="eyebrow">Your reading life</p><h1>My library</h1></div>
        <button type="button" class="btn btn-ghost btn-small" (click)="exportCsv()" [disabled]="!library.entries().length">Export CSV</button>
      </header>

      <div class="tabs" role="tablist">
        @for (t of tabs; track t.key) {
          <button type="button" role="tab" class="tab" [class.active]="tab() === t.key" [attr.aria-selected]="tab() === t.key" (click)="tab.set(t.key)">
            {{ t.label }} <span class="count">{{ counts()[t.key] }}</span>
          </button>
        }
      </div>

      <div class="tools">
        <input class="input" type="search" placeholder="Search title or author" [ngModel]="q()" (ngModelChange)="q.set($event)" aria-label="Search your library" />
        <select class="input" [ngModel]="sort()" (ngModelChange)="sort.set($event)" aria-label="Sort by">
          <option value="added">Newest added</option>
          <option value="title">Title A–Z</option>
          <option value="author">Author A–Z</option>
          <option value="rating">Highest rated</option>
          <option value="finished">Finish date</option>
        </select>
        <label class="privacy">
          <input type="checkbox" [checked]="isPublic()" (change)="togglePrivacy($any($event.target).checked)" />
          This shelf is public
        </label>
      </div>

      @if (!library.loaded()) {
        <p class="muted" aria-busy="true">Loading your library…</p>

      } @else if (tab() === 'read') {
        <!-- READ: one folder per month, for the chosen year -->
        <div class="yearbar">
          <label class="yearpick">
            <span>Year</span>
            <select class="input" [ngModel]="activeYear()" (ngModelChange)="pickYear(+$event)" aria-label="Choose a year">
              @for (y of years(); track y) { <option [value]="y">{{ y }}</option> }
            </select>
          </label>
          <p class="muted">{{ yearTotal() }} {{ yearTotal() === 1 ? 'book' : 'books' }} read in {{ activeYear() }}</p>
        </div>

        <ul class="folders">
          @for (f of folders(); track f.month) {
            <li [class.open]="activeMonth() === f.month">
              <button type="button" class="folder" [class.empty]="!f.books.length" (click)="openMonth.set(f.month)"
                      [attr.aria-pressed]="activeMonth() === f.month"
                      [attr.aria-label]="monthNames[f.month - 1] + ': ' + f.books.length + (f.books.length === 1 ? ' book' : ' books')">
                <span class="peek" aria-hidden="true">
                  @for (b of f.books.slice(0, 3); track b.id; let i = $index) {
                    <span class="mini" [style.--r]="(i - 1) * 7 + 'deg'"><app-cover [url]="b.book.coverUrl" [title]="b.book.title" /></span>
                  }
                </span>
                <img class="art" [src]="'/folders/' + monthFiles[f.month - 1] + '.png'" alt="" />
                @if (f.books.length) {
                  <span class="badge" aria-hidden="true">{{ f.books.length }}</span>
                } @else {
                  <svg class="sad" viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
                    <circle cx="24" cy="24" r="20" fill="#fff6e0" stroke="#2b2024" stroke-width="2.5" />
                    <circle cx="17" cy="20" r="2.6" fill="#2b2024" /><circle cx="31" cy="20" r="2.6" fill="#2b2024" />
                    <path d="M16 34 Q24 27 32 34" fill="none" stroke="#2b2024" stroke-width="2.5" stroke-linecap="round" />
                    <path d="M34 25 q3 4 0 6 q-3 -2 0 -6z" fill="#7cc4e8" />
                  </svg>
                }
              </button>
              <span class="mname">{{ monthNames[f.month - 1] }}</span>
            </li>
          }
        </ul>

        <section class="month-panel" aria-live="polite">
          <h2>{{ monthNames[activeMonth() - 1] }} {{ activeYear() }}</h2>
          @if (activeBooks().length) {
            <ul class="grid">
              @for (e of activeBooks(); track e.id) { <ng-container *ngTemplateOutlet="card; context: { $implicit: e }" /> }
            </ul>
          } @else {
            <div class="card empty sad-empty">
              <svg viewBox="0 0 48 48" width="64" height="64" aria-hidden="true">
                <circle cx="24" cy="24" r="20" fill="#fff6e0" stroke="#2b2024" stroke-width="2" />
                <circle cx="17" cy="20" r="2.4" fill="#2b2024" /><circle cx="31" cy="20" r="2.4" fill="#2b2024" />
                <path d="M16 34 Q24 27 32 34" fill="none" stroke="#2b2024" stroke-width="2.2" stroke-linecap="round" />
                <path d="M34 25 q3 4 0 6 q-3 -2 0 -6z" fill="#7cc4e8" />
              </svg>
              <h3>No books this month</h3>
              <p class="muted">{{ q() ? 'Nothing matches your search in this folder.' : emptyLine(activeMonth()) }}</p>
              <a routerLink="/" class="btn btn-ghost btn-small">Find something to read</a>
            </div>
          }
        </section>

      } @else if (!visible().length) {
        <div class="card empty">
          @if (library.entries().length === 0) {
            <h2>Your shelves are empty</h2>
            <p class="muted">Find a book you like and add it to your library.</p>
            <a routerLink="/" class="btn btn-primary">Discover books</a>
          } @else {
            <h2>Nothing here</h2>
            <p class="muted">{{ q() ? 'No book matches your search on this shelf.' : 'No book on this shelf yet.' }}</p>
          }
        </div>

      } @else {
        <ul class="grid">
          @for (e of visible(); track e.id) { <ng-container *ngTemplateOutlet="card; context: { $implicit: e }" /> }
        </ul>
      }
    </div>

    <!-- One book card, shared by every shelf -->
    <ng-template #card let-e>
      <li class="card item">
        <a [routerLink]="['/books', e.book.id]" class="cover"><app-cover [url]="e.book.coverUrl" [title]="e.book.title" /></a>
        <div class="body">
          <h2 class="title"><a [routerLink]="['/books', e.book.id]">{{ e.book.title }}</a></h2>
          <p class="muted">{{ e.book.author.name }}</p>

          <label class="status">
            <span class="sr-only">Shelf</span>
            <select class="input" [ngModel]="e.status" (ngModelChange)="move(e, $event)" [attr.aria-label]="'Shelf of ' + e.book.title">
              @for (s of shelves; track s) { <option [value]="s">{{ s | readingStatus }}</option> }
            </select>
          </label>

          @if (editingId() === e.id) {
            <app-entry-editor [entry]="e" (saved)="onEdited($event)" (cancelled)="editingId.set(null)" />
          } @else {
            @if (e.rating) { <p class="stars">{{ '★'.repeat(e.rating) }}<span class="off">{{ '★'.repeat(5 - e.rating) }}</span></p> }
            @if (e.review) { <p class="review">{{ e.review }}</p> }

            @if (e.status === 'reading') {
              <p class="muted small">{{ e.startDate ? 'Started ' + e.startDate : 'Started today' }}</p>
              <label class="finish">
                <span>Finished on</span>
                <input class="input" type="date" [min]="finishMin(e)" [max]="today" (change)="finish(e, $any($event.target))" [attr.aria-label]="'Finish date of ' + e.book.title" />
              </label>
              <p class="muted small">Pick the day you finished it and it moves to “Read”.</p>
            } @else if (e.status === 'read' && (e.startDate || e.finishDate)) {
              <p class="muted small">{{ e.startDate ? 'Started ' + e.startDate : '' }}{{ e.startDate && e.finishDate ? ' · ' : '' }}{{ e.finishDate ? 'Finished ' + e.finishDate : '' }}</p>
            }
            <div class="row">
              <button type="button" class="btn btn-ghost btn-small" (click)="editingId.set(e.id)">{{ e.status === 'tbr' ? 'Rate & review' : 'Edit details' }}</button>
              <button type="button" class="link-danger" (click)="remove(e)">Remove</button>
            </div>
          }
        </div>
      </li>
    </ng-template>
  `,
  styles: `
    .page { padding-top: 28px; padding-bottom: 60px; }
    .head { display: flex; justify-content: space-between; align-items: end; gap: 16px; margin-bottom: 22px; flex-wrap: wrap; }
    h1 { font-size: clamp(2rem, 4vw, 2.8rem); }
    .tabs { display: flex; gap: 8px; border-bottom: 1px solid var(--sand); margin-bottom: 18px; flex-wrap: wrap; }
    .tab { background: none; border: 0; padding: 10px 16px; font: inherit; font-weight: 600; color: var(--muted); border-bottom: 3px solid transparent; cursor: pointer; }
    .tab.active { color: var(--wine); border-bottom-color: var(--wine); }
    .count { background: var(--sand); border-radius: 999px; padding: 1px 9px; font-size: 0.8rem; margin-left: 4px; }
    .tools { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; margin-bottom: 22px; }
    .tools .input { width: auto; flex: 1 1 200px; max-width: 320px; }
    .privacy { display: flex; gap: 8px; align-items: center; font-size: 0.9rem; margin-left: auto; }

    /* year select */
    .yearbar { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-bottom: 6px; }
    .yearbar p { margin: 0; }
    .yearpick { display: flex; align-items: center; gap: 10px; font-weight: 600; }
    .yearpick .input { width: auto; min-width: 110px; }

    /* month folders */
    .folders { list-style: none; padding: 0; margin: 10px 0 30px; display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 26px 22px; }
    .folders li { display: grid; justify-items: center; gap: 4px; }
    .folder { position: relative; display: block; width: 100%; height: 176px; padding: 0; background: none; border: 0; cursor: pointer; transition: transform 0.2s ease; }
    .folder:hover, .folder:focus-visible { transform: translateY(-5px); }
    .art { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 132px; object-fit: contain; object-position: bottom; z-index: 2;
      filter: drop-shadow(0 6px 8px rgba(43, 32, 36, 0.2)); transition: filter 0.2s; }
    .folder.empty .art { opacity: 0.6; filter: saturate(0.45) drop-shadow(0 4px 6px rgba(43, 32, 36, 0.12)); }
    li.open .art { filter: drop-shadow(0 0 0 transparent) drop-shadow(0 8px 12px rgba(122, 28, 45, 0.35)); }
    .peek { position: absolute; left: 0; right: 0; bottom: 98px; display: flex; justify-content: center; align-items: flex-end; gap: 6px; z-index: 1; }
    .mini { display: block; width: 44px; transform: rotate(var(--r)); transform-origin: bottom center; border-radius: 3px; overflow: hidden; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3); transition: transform 0.2s; }
    .folder:hover .mini { transform: rotate(var(--r)) translateY(-6px); }
    .badge { position: absolute; z-index: 3; right: 12px; bottom: 112px; min-width: 26px; height: 26px; border-radius: 999px; background: var(--wine); color: #fff;
      font-size: 0.8rem; font-weight: 700; display: grid; place-items: center; padding: 0 6px; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3); }
    .sad { position: absolute; z-index: 3; left: 50%; bottom: 46px; transform: translateX(-50%); }
    .mname { font-family: var(--font-serif, serif); font-style: italic; font-size: 1.1rem; color: var(--ink); }
    li.open .mname { color: var(--wine); font-weight: 700; text-decoration: underline; text-underline-offset: 5px; text-decoration-thickness: 2px; }
    .month-panel h2 { font-size: 1.6rem; margin-bottom: 14px; }
    .sad-empty h3 { font-size: 1.3rem; margin: 0; }

    .grid { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 18px; }
    .item { display: grid; grid-template-columns: 110px 1fr; gap: 16px; padding: 16px; align-items: start; }
    .title { font-size: 1.15rem; margin-bottom: 2px; }
    .title a { color: var(--ink); }
    .body { display: grid; gap: 8px; min-width: 0; }
    .stars { margin: 0; color: var(--gold); letter-spacing: 2px; }
    .stars .off { color: var(--sand-dark); }
    .review { white-space: pre-line; margin: 0; font-size: 0.92rem; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
    .small { font-size: 0.82rem; margin: 0; }
    .finish { display: grid; gap: 4px; font-size: 0.85rem; font-weight: 600; }
    .row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .link-danger { background: none; border: 0; color: var(--danger); text-decoration: underline; cursor: pointer; font: inherit; font-size: 0.85rem; }
    .empty { padding: 44px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
    .sr-only { position: absolute; left: -999px; }
    @media (prefers-reduced-motion: reduce) { .folder, .mini, .art { transition: none; } }
    @media (max-width: 480px) { .grid { grid-template-columns: 1fr; } .item { grid-template-columns: 90px 1fr; } .folders { grid-template-columns: repeat(2, 1fr); gap: 20px 10px; } }
  `,
})
export class LibraryPage {
  readonly library = inject(LibraryService);
  private readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  readonly tabs: { key: Shelf; label: string }[] = [
    { key: 'read', label: 'Read' }, { key: 'tbr', label: 'Want to read' }, { key: 'reading', label: 'Currently reading' },
  ];
  readonly shelves: Shelf[] = ['tbr', 'reading', 'read'];
  readonly monthNames = MONTH_NAMES;
  readonly monthFiles = MONTH_FILES;
  readonly today = todayLocal();
  private readonly thisYear = new Date().getFullYear();

  readonly tab = signal<Shelf>('read');
  readonly q = signal('');
  readonly sort = signal<SortKey>('added');
  readonly editingId = signal<number | null>(null);
  readonly year = signal<number | null>(null);        // null = "choose for me"
  readonly openMonth = signal<number | null>(null);   // null = "choose for me"

  readonly counts = computed(() => ({ read: this.library.read().length, tbr: this.library.tbr().length, reading: this.library.reading().length }));

  // search + sort run in the browser on the signal: instant, no extra request
  readonly visible = computed(() => {
    const q = this.q().trim().toLowerCase();
    const list = this.library.entries().filter((e) => e.status === this.tab() && (!q || e.book.title.toLowerCase().includes(q) || e.book.author.name.toLowerCase().includes(q)));
    const by: Record<SortKey, (a: LibraryEntry, b: LibraryEntry) => number> = {
      added: (a, b) => b.dateAdded.localeCompare(a.dateAdded) || b.id - a.id,
      title: (a, b) => a.book.title.localeCompare(b.book.title),
      author: (a, b) => a.book.author.name.localeCompare(b.book.author.name),
      rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
      finished: (a, b) => (b.finishDate ?? '').localeCompare(a.finishDate ?? ''),
    };
    return [...list].sort(by[this.sort()]);
  });

  // ----- the Read shelf: years and month folders -----
  readonly years = computed(() => yearsOf(this.library.read(), this.thisYear));
  // default year: the newest year that has a read book (the current year if none)
  readonly activeYear = computed(() => this.year() ?? this.years().find((y) => groupByMonth(this.library.read(), y).some((f) => f.books.length)) ?? this.thisYear);
  readonly folders = computed(() => groupByMonth(this.visible(), this.activeYear()));
  readonly yearTotal = computed(() => groupByMonth(this.library.read(), this.activeYear()).reduce((n, f) => n + f.books.length, 0));
  readonly activeMonth = computed(() => this.openMonth() ?? latestMonthWithBooks(this.folders()) ?? (this.activeYear() === this.thisYear ? new Date().getMonth() + 1 : 12));
  readonly activeBooks = computed(() => this.folders()[this.activeMonth() - 1].books);

  readonly isPublic = computed(() => {
    const u = this.auth.user();
    if (!u) return false;
    return { read: u.readVisibility, tbr: u.tbrVisibility, reading: u.readingVisibility }[this.tab()] === 'public';
  });

  constructor() { this.library.ensureLoaded(); }

  pickYear(y: number): void { this.year.set(y); this.openMonth.set(null); }
  emptyLine(month: number): string { return EMPTY_LINES[month - 1]; }

  // earliest finish date: the day it was started, or January 1st of the release year
  finishMin(e: LibraryEntry): string | null {
    const release = e.book.publicationYear ? `${e.book.publicationYear}-01-01` : null;
    return e.startDate && (!release || e.startDate > release) ? e.startDate : release;
  }

  // Picking a finish date on a "Currently reading" book: the API moves it to "Read"
  finish(e: LibraryEntry, input: HTMLInputElement): void {
    const v = input.value;
    if (!v) return;
    const min = this.finishMin(e);
    if (v > this.today) { input.value = ''; this.toasts.show('The finish date cannot be in the future.', 'error'); return; }
    if (min && v < min) { input.value = ''; this.toasts.show(`The finish date cannot be before ${min}.`, 'error'); return; }
    this.library.update(e.id, { finishDate: v }).subscribe({
      next: (u) => { this.toasts.show('Finished! Moved to “Read”.', 'success', 2600); this.showInFolder(u); },
      error: () => { input.value = ''; this.toasts.show('Could not save the finish date.', 'error'); },
    });
  }

  // after a book becomes "Read", the Read tab opens on the right year and month
  private showInFolder(e: LibraryEntry): void {
    if (e.status !== 'read' || !e.finishDate) return;
    this.year.set(Number(e.finishDate.slice(0, 4)));
    this.openMonth.set(Number(e.finishDate.slice(5, 7)));
  }

  onEdited(e: LibraryEntry): void {
    this.editingId.set(null);
    this.showInFolder(e);
  }

  move(e: LibraryEntry, status: Shelf): void {
    this.library.update(e.id, { status }).subscribe({
      next: (u) => this.showInFolder(u),
      error: () => this.toasts.show('Could not move this book.', 'error'),
    });
  }

  async remove(e: LibraryEntry): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Remove this book?',
      message: `“${e.book.title}” will leave your library, and your rating, review and dates will be lost.`,
      confirmLabel: 'Remove', danger: true,
    });
    if (!ok) return;
    this.library.remove(e.id).subscribe({ next: () => this.toasts.show('Removed', 'success', 2000), error: () => this.toasts.show('Could not remove this book.', 'error') });
  }

  togglePrivacy(isPublic: boolean): void {
    this.library.setShelfVisibility(this.tab(), isPublic ? 'public' : 'private').subscribe({
      next: () => this.toasts.show(isPublic ? 'This shelf is now public' : 'This shelf is now private', 'success', 2200),
      error: () => this.toasts.show('Could not change the privacy.', 'error'),
    });
  }

  exportCsv(): void {
    this.library.exportCsv().subscribe((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'curio-library.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }
}