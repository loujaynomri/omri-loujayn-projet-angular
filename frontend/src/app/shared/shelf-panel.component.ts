import { Component, Input, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { apiErrorMessages } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { ConfirmService } from '../core/confirm.service';
import { LibraryService } from '../core/library.service';
import { Shelf } from '../core/models';
import { ToastService } from '../core/toast.service';
import { EntryEditorComponent } from './entry-editor.component';
import { ReadDatePipe, ReadingStatusPipe } from './pipes';
import { ShelfDates, ShelfDatesComponent } from './shelf-dates.component';

// The "put this book on a shelf" box of the book page.
@Component({
  selector: 'app-shelf-panel',
  imports: [EntryEditorComponent, ReadingStatusPipe, ReadDatePipe, ShelfDatesComponent, RouterLink],
  template: `
    @if (auth.isLoggedIn()) {
      <section class="card panel" aria-label="Your shelf">
        @if (!library.loaded()) {
          <p class="muted">Loading your library…</p>
        } @else if (entry(); as e) {
          <h2>On your shelf</h2>
          <div class="shelves" role="group" aria-label="Move this book to another shelf">
            @for (s of shelves; track s) {
              <button type="button" class="chip" [class.active]="e.status === s" [disabled]="busy()" (click)="move(s)">{{ s | readingStatus }}</button>
            }
          </div>

          @if (pending(); as p) {
            <app-shelf-dates [shelf]="p" [publicationYear]="e.book.publicationYear" [startValue]="e.startDate" [finishValue]="e.finishDate" [busy]="busy()" (confirmed)="confirmDates($event)" (cancelled)="pending.set(null)" />
          } @else if (!editing()) {
            <div class="summary">
              @if (e.rating) { <p class="stars" [attr.aria-label]="e.rating + ' out of 5'">{{ '★'.repeat(e.rating) }}<span class="off">{{ '★'.repeat(5 - e.rating) }}</span></p> }
              @if (e.review) { <p class="review">{{ e.review }}</p> }
              @if (e.startDate || e.finishDate) {
                <p class="muted small">
                  @if (e.startDate) { Started {{ e.startDate | readDate }} }
                  @if (e.startDate && e.finishDate) { · }
                  @if (e.finishDate) { Finished {{ e.finishDate | readDate }} }
                </p>
              }
            </div>
            <div class="row">
              <button type="button" class="btn btn-ghost btn-small" (click)="editing.set(true)">{{ e.rating || e.review ? 'Edit rating & review' : 'Rate & review' }}</button>
              <a routerLink="/library" class="btn btn-ghost btn-small">My library</a>
              <button type="button" class="link-danger" [disabled]="busy()" (click)="remove(e.id)">Remove</button>
            </div>
          } @else {
            <app-entry-editor [entry]="e" (saved)="editing.set(false)" (cancelled)="editing.set(false)" />
          }
        } @else {
          <h2>Add to your library</h2>
          @if (pending(); as p) {
            <app-shelf-dates [shelf]="p" [publicationYear]="publicationYear()" [busy]="busy()" (confirmed)="confirmDates($event)" (cancelled)="pending.set(null)" />
          } @else {
            <div class="row">
              @for (s of shelves; track s) {
                <button type="button" class="btn" [class.btn-primary]="s === 'tbr'" [class.btn-ghost]="s !== 'tbr'" [disabled]="busy()" (click)="add(s)">{{ s | readingStatus }}</button>
              }
            </div>
          }
        }
        @for (m of errors(); track m) { <p class="error-text">{{ m }}</p> }
      </section>
    }
  `,
  styles: `
    .panel { padding: 22px; display: grid; gap: 14px; max-width: 46em; border-left: 5px solid var(--accent); }
    h2 { font-size: 1.25rem; }
    .shelves, .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .stars { margin: 0; color: var(--gold); font-size: 1.3rem; letter-spacing: 2px; }
    .stars .off { color: var(--sand-dark); }
    .review { white-space: pre-line; margin: 6px 0; }
    .small { font-size: 0.85rem; margin: 0; }
    .link-danger { background: none; border: 0; color: var(--danger); text-decoration: underline; cursor: pointer; font: inherit; font-size: 0.88rem; }
  `,
})
export class ShelfPanelComponent {
  @Input({ required: true }) set bookId(v: number) { this._bookId.set(v); }
  // release year of the book (no earlier reading date is accepted)
  @Input() set bookYear(v: number | null | undefined) { this.publicationYear.set(v ?? null); }
  private readonly _bookId = signal(0);
  readonly publicationYear = signal<number | null>(null);
  // the shelf the reader just chose (Reading / Read): we ask WHEN before saving
  readonly pending = signal<'reading' | 'read' | null>(null);

  readonly auth = inject(AuthService);
  readonly library = inject(LibraryService);
  private readonly toasts = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  readonly shelves: Shelf[] = ['tbr', 'reading', 'read'];
  readonly busy = signal(false);
  readonly editing = signal(false);
  readonly errors = signal<string[]>([]);
  // recomputed whenever the library or the book changes
  readonly entry = computed(() => this.library.entries().find((e) => e.book.id === this._bookId()));

  constructor() { this.library.ensureLoaded(); }

  add(shelf: Shelf): void {
    if (shelf === 'tbr') { this.run(this.library.add(this._bookId(), shelf), 'Added to your library'); return; }
    this.pending.set(shelf); // asks when (month and year at least) before adding
  }
  confirmDates(d: ShelfDates): void {
    const shelf = this.pending();
    if (!shelf) return;
    const e = this.entry();
    const done = () => this.pending.set(null);
    if (e) this.run(this.library.update(e.id, { status: shelf, startDate: d.startDate, finishDate: d.finishDate }), 'Moved to “' + { reading: 'Currently reading', read: 'Read' }[shelf] + '”', done);
    else this.run(this.library.add(this._bookId(), shelf, d), 'Added to your library', done);
  }
  async move(shelf: Shelf): Promise<void> {
    const e = this.entry();
    if (!e || e.status === shelf) return;
    // going back to "Want to read" deletes the board of the book, so the reader must agree first
    if (shelf === 'tbr' && e.boardId) {
      const ok = await this.confirm.ask({
        title: 'Move back to “Want to read”?',
        message: 'This book will lose its board: your quotes, pictures and songs are deleted for good.',
        confirmLabel: 'Move and delete the board', danger: true,
      });
      if (!ok) return;
    }
    if (shelf !== 'tbr') { this.pending.set(shelf); return; } // asks when before moving
    this.run(this.library.update(e.id, { status: shelf }), 'Moved to “Want to read”');
  }
  async remove(id: number): Promise<void> {
    const hasBoard = !!this.entry()?.boardId;
    const ok = await this.confirm.ask({
      title: 'Remove this book?',
      message: 'It will leave your library, and your rating, review and dates will be lost' + (hasBoard ? ', together with its board (quotes, pictures and songs).' : '.'),
      confirmLabel: 'Remove', danger: true,
    });
    if (ok) this.run(this.library.remove(id), 'Removed from your library');
  }

  private run(obs: import('rxjs').Observable<unknown>, success: string, after?: () => void): void {
    this.busy.set(true);
    this.errors.set([]);
    obs.subscribe({
      next: () => { this.busy.set(false); after?.(); this.toasts.show(success, 'success', 2200); },
      error: (err) => { this.busy.set(false); this.errors.set(apiErrorMessages(err)); },
    });
  }
}
