import { Component, EventEmitter, Output, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConfirmService } from '../core/confirm.service';
import { LibraryService } from '../core/library.service';
import { LibraryEntry, Shelf } from '../core/models';
import { ToastService } from '../core/toast.service';
import { CoverComponent } from './cover.component';
import { EntryEditorComponent } from './entry-editor.component';
import { ReadDatePipe, ReadingStatusPipe } from './pipes';
import { ShelfDates, ShelfDatesComponent } from './shelf-dates.component';

// One book of the library: cover, shelf selector, rating, review, dates, edit and remove.
// Used by the shelves of My Library and by the "books read in <month>" page.
@Component({
  selector: 'app-library-card',
  imports: [RouterLink, CoverComponent, EntryEditorComponent, ReadingStatusPipe, ReadDatePipe, ShelfDatesComponent],
  host: { role: 'listitem' },
  template: `
    @let e = entry();
    <div class="card item">
      <a [routerLink]="['/books', e.book.id]" [queryParams]="{ view: 'mine' }" class="cover"><app-cover [url]="e.book.coverUrl" [title]="e.book.title" /></a>
      <div class="body">
        <h2 class="title"><a [routerLink]="['/books', e.book.id]" [queryParams]="{ view: 'mine' }">{{ e.book.title }}</a></h2>
        <p class="muted">{{ e.book.author.name }}</p>

        <label class="status">
          <span class="sr-only">Shelf</span>
          <select class="input" (change)="move($any($event.target))" [attr.aria-label]="'Shelf of ' + e.book.title">
            @for (s of shelves; track s) { <option [value]="s" [selected]="s === e.status">{{ s | readingStatus }}</option> }
          </select>
        </label>

        @if (pending(); as p) {
          <app-shelf-dates [shelf]="p" [publicationYear]="e.book.publicationYear" [startValue]="e.startDate" [finishValue]="e.finishDate" [busy]="saving()" (confirmed)="confirmDates($event)" (cancelled)="pending.set(null)" />
        } @else if (editing()) {
          <app-entry-editor [entry]="e" (saved)="editing.set(false)" (cancelled)="editing.set(false)" />
        } @else {
          @if (e.rating) { <p class="stars">{{ '★'.repeat(e.rating) }}<span class="off">{{ '★'.repeat(5 - e.rating) }}</span></p> }
          @if (e.review) { <p class="review">{{ e.review }}</p> }

          @if (e.status === 'reading') {
            <p class="muted small">{{ e.startDate ? 'Started ' + (e.startDate | readDate) : 'Started today' }}</p>
            <button type="button" class="btn btn-ghost btn-small finish" (click)="pending.set('read')" [attr.aria-label]="'I finished ' + e.book.title">I finished it</button>
          } @else if (e.status === 'read' && (e.startDate || e.finishDate)) {
            <p class="muted small">{{ e.startDate ? 'Started ' + (e.startDate | readDate) : '' }}{{ e.startDate && e.finishDate ? ' · ' : '' }}{{ e.finishDate ? 'Finished ' + (e.finishDate | readDate) : '' }}</p>
          }
          <div class="row">
            <button type="button" class="btn btn-ghost btn-small" (click)="editing.set(true)">{{ e.status === 'tbr' ? 'Rate & review' : 'Edit details' }}</button>
            <button type="button" class="link-danger" (click)="remove()">Remove</button>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; }
    .item { display: grid; grid-template-columns: 110px 1fr; gap: 16px; padding: 16px; align-items: start; height: 100%; }
    .title { font-size: 1.15rem; margin-bottom: 2px; }
    .title a { color: var(--ink); }
    .body { display: grid; gap: 8px; min-width: 0; }
    .stars { margin: 0; color: var(--gold); letter-spacing: 2px; }
    .stars .off { color: var(--sand-dark); }
    .review { white-space: pre-line; margin: 0; font-size: 0.92rem; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
    .small { font-size: 0.82rem; margin: 0; }
    .finish { justify-self: start; }
    .row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .link-danger { background: none; border: 0; color: var(--danger); text-decoration: underline; cursor: pointer; font: inherit; font-size: 0.85rem; }
    .sr-only { position: absolute; left: -999px; }
    @media (max-width: 480px) { .item { grid-template-columns: 90px 1fr; } }
  `,
})
export class LibraryCardComponent {
  readonly entry = input.required<LibraryEntry>();
  // tells the parent that the book changed shelf (the parent may want to react)
  @Output() changed = new EventEmitter<LibraryEntry>();

  private readonly library = inject(LibraryService);
  private readonly toasts = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  readonly shelves: Shelf[] = ['tbr', 'reading', 'read'];
  readonly editing = signal(false);
  // the shelf just chosen (Reading / Read): we ask WHEN (month and year at least) before saving
  readonly pending = signal<'reading' | 'read' | null>(null);
  readonly saving = signal(false);

  confirmDates(d: ShelfDates): void {
    const shelf = this.pending();
    if (!shelf) return;
    this.saving.set(true);
    this.library.update(this.entry().id, { status: shelf, startDate: d.startDate, finishDate: d.finishDate }).subscribe({
      next: (u) => { this.saving.set(false); this.pending.set(null); this.toasts.show(shelf === 'read' ? 'Moved to “Read”.' : 'Moved to “Currently reading”.', 'success', 2400); this.changed.emit(u); },
      error: () => { this.saving.set(false); this.toasts.show('Could not save these dates.', 'error'); },
    });
  }

  async move(select: HTMLSelectElement): Promise<void> {
    const e = this.entry();
    const status = select.value as Shelf;
    // going back to "Want to read" deletes the board of the book, so the reader must agree first
    if (status === 'tbr' && e.boardId) {
      const ok = await this.confirm.ask({
        title: 'Move back to “Want to read”?',
        message: `“${e.book.title}” will lose its board: your quotes, pictures and songs are deleted for good.`,
        confirmLabel: 'Move and delete the board', danger: true,
      });
      if (!ok) { select.value = e.status; return; } // put the dropdown back
    }
    if (status !== 'tbr') { select.value = e.status; this.pending.set(status); return; } // asks when, then saves
    this.library.update(e.id, { status }).subscribe({
      next: (u) => this.changed.emit(u),
      error: () => { select.value = e.status; this.toasts.show('Could not move this book.', 'error'); },
    });
  }

  async remove(): Promise<void> {
    const e = this.entry();
    const ok = await this.confirm.ask({
      title: 'Remove this book?',
      message: `“${e.book.title}” will leave your library, and your rating, review and dates will be lost` + (e.boardId ? ', together with its board (quotes, pictures and songs).' : '.'),
      confirmLabel: 'Remove', danger: true,
    });
    if (!ok) return;
    this.library.remove(e.id).subscribe({ next: () => this.toasts.show('Removed', 'success', 2000), error: () => this.toasts.show('Could not remove this book.', 'error') });
  }
}
