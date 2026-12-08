import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LibraryService } from '../../core/library.service';
import { LibraryEntry, Shelf } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CoverComponent } from '../../shared/cover.component';
import { EntryEditorComponent } from '../../shared/entry-editor.component';
import { ReadingStatusPipe } from '../../shared/pipes';

type SortKey = 'added' | 'title' | 'author' | 'rating' | 'finished';

@Component({
  selector: 'app-library-page',
  imports: [FormsModule, RouterLink, CoverComponent, EntryEditorComponent, ReadingStatusPipe],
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
          @for (e of visible(); track e.id) {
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
                  <app-entry-editor [entry]="e" (saved)="editingId.set(null)" (cancelled)="editingId.set(null)" />
                } @else {
                  @if (e.rating) { <p class="stars">{{ '★'.repeat(e.rating) }}<span class="off">{{ '★'.repeat(5 - e.rating) }}</span></p> }
                  @if (e.review) { <p class="review">{{ e.review }}</p> }
                  @if (e.startDate || e.finishDate) {
                    <p class="muted small">{{ e.startDate ? 'Started ' + e.startDate : '' }}{{ e.startDate && e.finishDate ? ' · ' : '' }}{{ e.finishDate ? 'Finished ' + e.finishDate : '' }}</p>
                  }
                  <div class="row">
                    <button type="button" class="btn btn-ghost btn-small" (click)="editingId.set(e.id)">Rate &amp; review</button>
                    <button type="button" class="link-danger" (click)="remove(e)">Remove</button>
                  </div>
                }
              </div>
            </li>
          }
        </ul>
      }
    </div>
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
    .grid { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 18px; }
    .item { display: grid; grid-template-columns: 110px 1fr; gap: 16px; padding: 16px; align-items: start; }
    .title { font-size: 1.15rem; margin-bottom: 2px; }
    .title a { color: var(--ink); }
    .body { display: grid; gap: 8px; min-width: 0; }
    .stars { margin: 0; color: var(--gold); letter-spacing: 2px; }
    .stars .off { color: var(--sand-dark); }
    .review { white-space: pre-line; margin: 0; font-size: 0.92rem; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
    .small { font-size: 0.82rem; margin: 0; }
    .row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .link-danger { background: none; border: 0; color: var(--danger); text-decoration: underline; cursor: pointer; font: inherit; font-size: 0.85rem; }
    .empty { padding: 44px 24px; text-align: center; display: grid; gap: 12px; justify-items: center; }
    .sr-only { position: absolute; left: -999px; }
    @media (max-width: 480px) { .grid { grid-template-columns: 1fr; } .item { grid-template-columns: 90px 1fr; } }
  `,
})
export class LibraryPage {
  readonly library = inject(LibraryService);
  private readonly auth = inject(AuthService);
  private readonly toasts = inject(ToastService);

  readonly tabs: { key: Shelf; label: string }[] = [
    { key: 'read', label: 'Read' }, { key: 'tbr', label: 'Want to read' }, { key: 'reading', label: 'Currently reading' },
  ];
  readonly shelves: Shelf[] = ['tbr', 'reading', 'read'];

  readonly tab = signal<Shelf>('read');
  readonly q = signal('');
  readonly sort = signal<SortKey>('added');
  readonly editingId = signal<number | null>(null);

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

  readonly isPublic = computed(() => {
    const u = this.auth.user();
    if (!u) return false;
    return { read: u.readVisibility, tbr: u.tbrVisibility, reading: u.readingVisibility }[this.tab()] === 'public';
  });

  constructor() { this.library.ensureLoaded(); }

  move(e: LibraryEntry, status: Shelf): void {
    this.library.update(e.id, { status }).subscribe({ error: () => this.toasts.show('Could not move this book.', 'error') });
  }

  remove(e: LibraryEntry): void {
    if (!confirm(`Remove “${e.book.title}” from your library?`)) return;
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