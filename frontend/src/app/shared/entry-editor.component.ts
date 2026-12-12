import { Component, EventEmitter, Input, OnChanges, Output, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { apiErrorMessages } from '../core/api-error';
import { LibraryService } from '../core/library.service';
import { LibraryEntry } from '../core/models';
import { ToastService } from '../core/toast.service';
import { MonthYearPickerComponent } from './month-year-picker.component';
import { readDateOrder, readDateRange } from './partial-date';

// Reactive form to edit what a reader says about a book: rating, review, start and finish dates.
// Used on the book page and inside each card of My Library.
@Component({
  selector: 'app-entry-editor',
  imports: [ReactiveFormsModule, MonthYearPickerComponent],
  template: `
    <form [formGroup]="form" (ngSubmit)="save()" class="editor">
      <fieldset class="rating">
        <legend>Your rating</legend>
        @for (n of [1, 2, 3, 4, 5]; track n) {
          <button type="button" class="star" [class.on]="(form.value.rating ?? 0) >= n" (click)="setRating(n)" [attr.aria-label]="n + ' star' + (n > 1 ? 's' : '')">★</button>
        }
        @if (form.value.rating) { <button type="button" class="clear" (click)="setRating(null)">clear</button> }
      </fieldset>

      <label class="field">
        <span>Your review</span>
        <textarea class="input" rows="4" maxlength="5000" formControlName="review" placeholder="What did you think?"></textarea>
      </label>

      @if (entry.status !== 'tbr') {
        <div class="dates">
          <app-month-year-picker label="Started" [minYear]="entry.book.publicationYear" [value]="form.controls.startDate.value" (valueChange)="setDate('startDate', $event)" />
          <app-month-year-picker label="Finished" [minYear]="entry.book.publicationYear" [value]="form.controls.finishDate.value" (valueChange)="setDate('finishDate', $event)" />
        </div>
        <p class="hint">The month and the year are enough: choose the day only if you remember it.</p>
        @if (entry.status === 'reading') { <p class="hint">Add a finish date and this book moves to “Read”.</p> }
      }
      @for (c of dateControls; track c.key) {
        @if (form.controls[c.key].hasError('needMonth')) { <p class="error-text">{{ c.label }}: please choose the month too.</p> }
        @if (form.controls[c.key].hasError('beforeMin')) { <p class="error-text">{{ c.label }} cannot be before the book came out ({{ entry.book.publicationYear }}).</p> }
        @if (form.controls[c.key].hasError('afterMax')) { <p class="error-text">{{ c.label }} cannot be in the future.</p> }
      }
      @if (form.hasError('dateOrder')) { <p class="error-text">The finish date cannot be before the start date.</p> }
      @for (m of errors(); track m) { <p class="error-text">{{ m }}</p> }

      <div class="actions">
        <button class="btn btn-primary btn-small" type="submit" [disabled]="form.invalid || saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
        <button class="btn btn-ghost btn-small" type="button" (click)="cancelled.emit()">Cancel</button>
      </div>
    </form>
  `,
  styles: `
    .editor { display: grid; gap: 12px; }
    .field { display: grid; gap: 4px; font-size: 0.85rem; font-weight: 600; }
    .dates { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .rating { border: 0; padding: 0; margin: 0; display: flex; align-items: center; gap: 2px; }
    .rating legend { font-size: 0.85rem; font-weight: 600; float: left; margin-right: 10px; padding: 0; line-height: 2; }
    .star { background: none; border: 0; font-size: 1.7rem; color: var(--sand-dark); cursor: pointer; padding: 0 2px; line-height: 1; }
    .star.on { color: var(--gold); }
    .clear { background: none; border: 0; color: var(--muted); font-size: 0.8rem; margin-left: 8px; cursor: pointer; text-decoration: underline; }
    .actions { display: flex; gap: 8px; }
    .hint { margin: -4px 0 0; font-size: 0.82rem; color: var(--muted); }
  `,
})
export class EntryEditorComponent implements OnChanges {
  @Input({ required: true }) entry!: LibraryEntry;
  @Output() saved = new EventEmitter<LibraryEntry>();
  @Output() cancelled = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);
  private readonly library = inject(LibraryService);
  private readonly toasts = inject(ToastService);

  readonly saving = signal(false);
  readonly errors = signal<string[]>([]);

  // Dates: month + year at least (the day is optional), not in the future, not before the release year of the book
  readonly dateControls = [{ key: 'startDate', label: 'The start date' }, { key: 'finishDate', label: 'The finish date' }] as const;
  private minYear(): number | null { return this.entry?.book.publicationYear ?? null; }

  readonly form = this.fb.group(
    {
      rating: this.fb.control<number | null>(null),
      review: this.fb.control(''),
      startDate: this.fb.control('', { validators: [readDateRange(() => this.minYear())] }),
      finishDate: this.fb.control('', { validators: [readDateRange(() => this.minYear())] }),
    },
    { validators: readDateOrder('startDate', 'finishDate') },
  );

  ngOnChanges(): void {
    this.form.reset({ rating: this.entry.rating, review: this.entry.review ?? '', startDate: this.entry.startDate ?? '', finishDate: this.entry.finishDate ?? '' });
  }

  setRating(n: number | null): void { this.form.patchValue({ rating: n }); }
  setDate(key: 'startDate' | 'finishDate', value: string): void { this.form.controls[key].setValue(value); this.form.controls[key].markAsDirty(); }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.errors.set([]);
    // empty fields are sent as null so the API clears them
    this.library.update(this.entry.id, { rating: v.rating, review: v.review?.trim() || null, startDate: v.startDate || null, finishDate: v.finishDate || null }).subscribe({
      next: (e) => { this.saving.set(false); this.toasts.show('Saved', 'success', 2000); this.saved.emit(e); },
      error: (err) => { this.saving.set(false); this.errors.set(apiErrorMessages(err)); },
    });
  }
}
