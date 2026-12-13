import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LibraryService } from '../../core/library.service';
import { LibraryEntry, Shelf } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CoverComponent } from '../../shared/cover.component';
import { LibraryCardComponent } from '../../shared/library-card.component';
import { FIRST_YEAR, MONTH_FILES, MONTH_NAMES, allYears, groupByMonth } from '../../shared/month-folders';

type SortKey = 'added' | 'title' | 'author' | 'rating' | 'finished';

@Component({
  selector: 'app-library-page',
  imports: [FormsModule, RouterLink, NgTemplateOutlet, CoverComponent, LibraryCardComponent],
  template: `
    <div class="container page">
      <header class="head">
        <div><h1>My library</h1></div>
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
        <!-- no search / sort on the Read shelf: it is browsed by year and month -->
        @if (tab() !== 'read') {
          <input class="input" type="search" placeholder="Search title or author" [ngModel]="q()" (ngModelChange)="q.set($event)" aria-label="Search your library" />
          <select class="input" [ngModel]="sort()" (ngModelChange)="sort.set($event)" aria-label="Sort by">
            <option value="added">Newest added</option>
            <option value="title">Title A–Z</option>
            <option value="author">Author A–Z</option>
            <option value="rating">Highest rated</option>
          </select>
        }
        <label class="privacy">
          <input type="checkbox" [checked]="isPublic()" (change)="togglePrivacy($any($event.target).checked)" />
          This shelf is public
        </label>
      </div>

      @if (!library.loaded()) {
        <p class="muted" aria-busy="true">Loading your library…</p>

      } @else if (tab() === 'read') {
        <!-- READ: one folder per month. A folder with books opens its own page; an empty one shows a small note. -->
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
            <li>
              @if (f.books.length) {
                <a class="folder" [routerLink]="['/library', 'read', activeYear(), f.month]"
                   [attr.aria-label]="monthNames[f.month - 1] + ' ' + activeYear() + ': ' + f.books.length + (f.books.length === 1 ? ' book' : ' books') + '. Open'">
                  <ng-container *ngTemplateOutlet="art; context: { $implicit: f }" />
                </a>
              } @else {
                <button type="button" class="folder empty" (click)="showNote(f.month)"
                        [attr.aria-label]="monthNames[f.month - 1] + ' ' + activeYear() + ': no books read this month'">
                  <ng-container *ngTemplateOutlet="art; context: { $implicit: f }" />
                </button>
                <span class="note" [class.show]="noteMonth() === f.month" role="status">{{ noteMonth() === f.month ? 'No books read this month' : '' }}</span>
                <span class="note hover" aria-hidden="true">No books read this month</span>
              }
              <span class="mname">{{ monthNames[f.month - 1] }}</span>
            </li>
          }
        </ul>

      } @else if (!visible().length) {
        <div class="card empty-card">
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
        @if (tab() === 'tbr') {
          <section class="wishlist" aria-label="Wish list">
            <p class="wish">Wish list</p>
            <div class="basket" aria-hidden="true">
              @for (e of visible().slice(0, 6); track e.id; let i = $index) {
                <span [class]="'bk b' + i"><app-cover [url]="e.book.coverUrl" [title]="e.book.title" /><i class="dot">{{ i + 1 < 10 ? '0' + (i + 1) : i + 1 }}</i></span>
              }
            </div>
            <p class="cap type">
              @for (e of visible().slice(0, 6); track e.id; let i = $index) { {{ i + 1 < 10 ? '0' : '' }}{{ i + 1 }}: {{ e.book.title }} - {{ e.book.author.name }}{{ i < visible().slice(0, 6).length - 1 ? '; ' : '' }} }
            </p>
          </section>
        }
        <div class="grid" role="list">
          @for (e of visible(); track e.id) { <app-library-card [entry]="e" /> }
        </div>
      }
    </div>

    <!-- The inside of a month folder: the pictures, the covers peeking out, the counter or the sad face -->
    <ng-template #art let-f>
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
    </ng-template>
  `,
  styles: `
    .page { padding-top: 28px; padding-bottom: 60px; }
    .head { display: flex; justify-content: space-between; align-items: end; gap: 16px; margin-bottom: 22px; flex-wrap: wrap; }
    h1 { font-size: clamp(2.8rem, 6vw, 4.4rem); line-height: 1; }
    .wish { font-size: 3rem; font-family: var(--serif); font-weight: 500; margin: 0 0 18px; line-height: 1; }
    .wishlist { display: grid; justify-items: center; text-align: center; margin: 4px 0 34px; }
    .wish { font-size: clamp(2.4rem, 5vw, 3.4rem); margin: 6px 0 14px; line-height: 1.1; }
    .ver { font-size: 1.2rem; background: color-mix(in srgb, #b8606a 28%, transparent); border-left: 2px solid #b8606a; border-right: 2px solid #b8606a; padding: 2px 14px; margin: 6px 0 22px; }
    /* a wire shopping basket full of the books you want, numbered like in a wish-list poster */
    .basket { position: relative; width: min(640px, 100%); height: 320px; border: 6px solid #7e848d; border-top-width: 0; border-radius: 0 0 34px 34px; margin-top: 64px;
      background: repeating-linear-gradient(90deg, transparent 0 22px, rgba(126, 132, 141, 0.55) 22px 24px), repeating-linear-gradient(0deg, transparent 0 22px, rgba(126, 132, 141, 0.55) 22px 24px); box-shadow: 0 18px 24px -14px rgba(30, 20, 20, 0.5); }
    .basket::before { content: ''; position: absolute; left: -14px; right: -14px; top: -12px; height: 12px; border: 6px solid #7e848d; border-radius: 10px 10px 0 0; border-bottom: 0; background: transparent; }
    .bk { position: absolute; width: 138px; }
    .bk app-cover { box-shadow: 0 10px 16px -6px rgba(30, 20, 20, 0.55); }
    .dot { position: absolute; top: -9px; left: -9px; width: 26px; height: 26px; border-radius: 50%; background: var(--burgundy); color: #fff; font: 600 0.72rem/26px var(--sans); text-align: center; }
    .b0 { left: 4%; top: -46px; transform: rotate(-9deg); } .b1 { left: 30%; top: -64px; transform: rotate(12deg); z-index: 1; } .b2 { right: 4%; top: -52px; transform: rotate(8deg); }
    .b3 { right: 8%; top: 70px; transform: rotate(-12deg); } .b4 { left: 36%; top: 56px; transform: rotate(-6deg); width: 152px; z-index: 2; } .b5 { left: 2%; top: 74px; transform: rotate(10deg); }
    .cap { max-width: 640px; font-size: 0.82rem; margin-top: 26px; text-align: left; color: var(--muted); }
    @media (max-width: 600px) { .bk { width: 96px; } .basket { height: 250px; } .b4 { width: 104px; } }
    .tabs { display: flex; gap: 6px; border-bottom: 2px solid var(--sand-dark); margin-bottom: 22px; flex-wrap: wrap; }
    .tab { background: color-mix(in srgb, var(--sand) 70%, transparent); border: 1.5px solid var(--sand-dark); border-bottom: 0; border-radius: 10px 10px 0 0; padding: 9px 18px; font: inherit; font-weight: 600; color: var(--muted); cursor: pointer; margin-bottom: -2px; }
    .tab.active { color: var(--accent); background: var(--parchment); padding-bottom: 12px; }
    .count { background: var(--sand-dark); color: var(--ink); border-radius: 999px; padding: 1px 9px; font-size: 0.8rem; margin-left: 4px; }
    .tools { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; margin-bottom: 22px; }
    .tools .input { width: auto; flex: 1 1 200px; max-width: 320px; }
    .privacy { display: flex; gap: 8px; align-items: center; font-size: 0.9rem; margin-left: auto; }

    .yearbar { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-bottom: 6px; }
    .yearbar p { margin: 0; }
    .yearpick { display: flex; align-items: center; gap: 10px; font-weight: 600; }
    .yearpick .input { width: auto; min-width: 110px; }

    .folders { list-style: none; padding: 0; margin: 10px 0 30px; display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 26px 22px; }
    .folders li { position: relative; display: grid; justify-items: center; gap: 4px; }
    .folder { position: relative; display: block; width: 100%; height: 176px; padding: 0; background: none; border: 0; cursor: pointer; transition: transform 0.2s ease; }
    .folder:hover, .folder:focus-visible { transform: translateY(-5px); }
    .art { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; height: 132px; object-fit: contain; object-position: bottom; z-index: 2;
      filter: drop-shadow(0 6px 8px rgba(43, 32, 36, 0.2)); }
    .folder.empty .art { opacity: 0.6; filter: saturate(0.45) drop-shadow(0 4px 6px rgba(43, 32, 36, 0.12)); }
    .peek { position: absolute; left: 0; right: 0; bottom: 98px; display: flex; justify-content: center; align-items: flex-end; gap: 6px; z-index: 1; }
    .mini { display: block; width: 44px; transform: rotate(var(--r)); transform-origin: bottom center; border-radius: 3px; overflow: hidden; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3); transition: transform 0.2s; }
    .folder:hover .mini { transform: rotate(var(--r)) translateY(-6px); }
    .badge { position: absolute; z-index: 3; right: 12px; bottom: 112px; min-width: 26px; height: 26px; border-radius: 999px; background: var(--btn); color: #fff;
      font-size: 0.8rem; font-weight: 700; display: grid; place-items: center; padding: 0 6px; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3); }
    .sad { position: absolute; z-index: 3; left: 50%; bottom: 46px; transform: translateX(-50%); }
    .mname { font-family: var(--serif); font-style: italic; font-size: 1.1rem; color: var(--ink); }

    /* the little note above an empty month (hover on a computer, tap on a phone) */
    .note { position: absolute; z-index: 6; left: 50%; top: 14px; transform: translate(-50%, 8px); opacity: 0; pointer-events: none; white-space: nowrap;
      background: var(--ink); color: var(--paper); font-size: 0.82rem; font-weight: 600; padding: 7px 14px; border-radius: 999px; box-shadow: var(--shadow-lift); transition: opacity 0.2s, transform 0.2s; }
    .note::after { content: ''; position: absolute; left: 50%; bottom: -5px; width: 10px; height: 10px; background: var(--ink); transform: translateX(-50%) rotate(45deg); }
    .note.show { opacity: 1; transform: translate(-50%, 0); }
    .note:not(.hover):not(.show) { display: none; }
    li:hover > .note.hover { opacity: 1; transform: translate(-50%, 0); }
    li:has(.note.show) > .note.hover { display: none; }

    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 18px; }
    .empty-card { padding: 44px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
    @media (prefers-reduced-motion: reduce) { .folder, .mini, .note { transition: none; } }
    @media (max-width: 480px) { .grid { grid-template-columns: 1fr; } .folders { grid-template-columns: repeat(2, 1fr); gap: 20px 10px; } }
  `,
})
export class LibraryPage {
  readonly library = inject(LibraryService);
  private readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  // the chosen year lives in the address (?year=2023), so the Back button and the "back to folders" link keep it
  readonly yearParam = input<string | undefined>(undefined, { alias: 'year' });

  readonly tabs: { key: Shelf; label: string }[] = [
    { key: 'read', label: 'Read' }, { key: 'tbr', label: 'Want to read' }, { key: 'reading', label: 'Currently reading' },
  ];
  readonly monthNames = MONTH_NAMES;
  readonly monthFiles = MONTH_FILES;
  private readonly thisYear = new Date().getFullYear();

  readonly tab = signal<Shelf>('read');
  readonly q = signal('');
  readonly sort = signal<SortKey>('added');
  readonly noteMonth = signal<number | null>(null);

  readonly counts = computed(() => ({ read: this.library.read().length, tbr: this.library.tbr().length, reading: this.library.reading().length }));

  // Want to read / Currently reading: search + sort run in the browser on the signal (instant)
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

  // ----- the Read shelf: every year since 1950, and 12 month folders -----
  readonly years = computed(() => allYears(this.library.read(), this.thisYear));
  readonly activeYear = computed(() => {
    const y = Number(this.yearParam());
    if (Number.isInteger(y) && y >= FIRST_YEAR - 100 && y <= this.thisYear) return y;
    // default: the newest year that holds a read book (this year if none)
    return this.years().find((yr) => groupByMonth(this.library.read(), yr).some((f) => f.books.length)) ?? this.thisYear;
  });
  readonly folders = computed(() => groupByMonth(this.library.read(), this.activeYear()));
  readonly yearTotal = computed(() => this.folders().reduce((n, f) => n + f.books.length, 0));

  readonly isPublic = computed(() => {
    const u = this.auth.user();
    if (!u) return false;
    return { read: u.readVisibility, tbr: u.tbrVisibility, reading: u.readingVisibility }[this.tab()] === 'public';
  });

  constructor() { this.library.ensureLoaded(); }

  pickYear(y: number): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: { year: y }, replaceUrl: true });
  }

  // tap on an empty month: a small note appears for two seconds
  showNote(month: number): void {
    this.noteMonth.set(month);
    setTimeout(() => { if (this.noteMonth() === month) this.noteMonth.set(null); }, 2200);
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
