import { Component, EventEmitter, Output, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConfirmService } from '../core/confirm.service';
import { LibraryService } from '../core/library.service';
import { LibraryEntry, Shelf } from '../core/models';
import { ToastService } from '../core/toast.service';
import { CoverComponent } from './cover.component';
import { EntryEditorComponent } from './entry-editor.component';
import { ReadingStatusPipe } from './pipes';
import { todayLocal } from './validators';

// One book of the library: cover, shelf selector, rating, review, dates, edit and remove.
// Used by the shelves of My Library and by the "books read in <month>" page.
@Component({
  selector: 'app-library-card',
  imports: [RouterLink, CoverComponent, EntryEditorComponent, ReadingStatusPipe],
  host: { role: 'listitem' },
  template: `
    @let e = entry();
    <div class="card item">
      <a [routerLink]="['/books', e.book.id]" class="cover"><app-cover [url]="e.book.coverUrl" [title]="e.book.title" /></a>
      <div class="body">
        <h2 class="title"><a [routerLink]="['/books', e.book.id]">{{ e.book.title }}</a></h2>
        <p class="muted">{{ e.book.author.name }}</p>

        <label class="status">
          <span class="sr-only">Shelf</span>
          <select class="input" (change)="move($any($event.target))" [attr.aria-label]="'Shelf of ' + e.book.title">
            @for (s of shelves; track s) { <option [value]="s" [selected]="s === e.status">{{ s | readingStatus }}</option> }
          </select>
        </label>

        @if (editing()) {
          <app-entry-editor [entry]="e" (saved)="editing.set(false)" (cancelled)="editing.set(false)" />
        } @else {
          @if (e.rating) { <p class="stars">{{ '★'.repeat(e.rating) }}<span class="off">{{ '★'.repeat(5 - e.rating) }}</span></p> }
          @if (e.review) { <p class="review">{{ e.review }}</p> }

          @if (e.status === 'reading') {
            <p class="muted small">{{ e.startDate ? 'Started ' + e.startDate : 'Started today' }}</p>
            <label class="finish">
              <span>Finished on</span>
              <input class="input" type="date" [min]="finishMin()" [max]="today" (change)="finish($any($event.target))" [attr.aria-label]="'Finish date of ' + e.book.title" />
            </label>
            <p class="muted small">Pick the day you finished it and it moves to “Read”.</p>
          } @else if (e.status === 'read' && (e.startDate || e.finishDate)) {
            <p class="muted small">{{ e.startDate ? 'Started ' + e.startDate : '' }}{{ e.startDate && e.finishDate ? ' · ' : '' }}{{ e.finishDate ? 'Finished ' + e.finishDate : '' }}</p>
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
    .finish { display: grid; gap: 4px; font-size: 0.85rem; font-weight: 600; }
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
  readonly today = todayLocal();
  readonly editing = signal(false);

  // earliest finish date: the day it was started, or January 1st of the release year
  finishMin(): string | null {
    const e = this.entry();
    const release = e.book.publicationYear ? `${e.book.publicationYear}-01-01` : null;
    return e.startDate && (!release || e.startDate > release) ? e.startDate : release;
  }

  // Picking a finish date on a "Currently reading" book: the API moves it to "Read"
  finish(input: HTMLInputElement): void {
    const v = input.value;
    if (!v) return;
    const min = this.finishMin();
    if (v > this.today) { input.value = ''; this.toasts.show('The finish date cannot be in the future.', 'error'); return; }
    if (min && v < min) { input.value = ''; this.toasts.show(`The finish date cannot be before ${min}.`, 'error'); return; }
    this.library.update(this.entry().id, { finishDate: v }).subscribe({
      next: (u) => { this.toasts.show('Finished! Moved to “Read”.', 'success', 2600); this.changed.emit(u); },
      error: () => { input.value = ''; this.toasts.show('Could not save the finish date.', 'error'); },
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
