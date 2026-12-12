import { Component, EventEmitter, Input, OnInit, Output, computed, signal } from '@angular/core';
import { MonthYearPickerComponent } from './month-year-picker.component';
import { compareLoose, currentMonth } from './partial-date';
import { todayLocal } from './validators';

export interface ShelfDates { startDate: string | null; finishDate: string | null; }

// Shown when a book goes onto "Currently reading" or "Read": the reader tells WHEN (month and year at least; the day is optional).
@Component({
  selector: 'app-shelf-dates',
  imports: [MonthYearPickerComponent],
  template: `
    <div class="box" role="group" [attr.aria-label]="shelf === 'read' ? 'When did you read it?' : 'When did you start it?'">
      <p class="q">{{ shelf === 'read' ? 'When did you read it?' : 'When did you start it?' }}</p>
      <p class="hint">The month and the year are enough, the day is optional.</p>
      <app-month-year-picker [label]="shelf === 'read' ? 'Started (optional)' : 'Started'" [minYear]="publicationYear" [value]="start()" (valueChange)="start.set($event)" />
      @if (shelf === 'read') {
        <app-month-year-picker label="Finished" [minYear]="publicationYear" [value]="finish()" (valueChange)="finish.set($event)" />
      }
      @for (m of problems(); track m) { <p class="error-text">{{ m }}</p> }
      <div class="actions">
        <button type="button" class="btn btn-primary btn-small" [disabled]="problems().length > 0 || busy" (click)="ok()">{{ busy ? 'Saving…' : 'Save' }}</button>
        <button type="button" class="btn btn-ghost btn-small" (click)="cancelled.emit()">Cancel</button>
      </div>
    </div>
  `,
  styles: `
    .box { display: grid; gap: 12px; padding: 14px; border: 1.5px dashed var(--sand-dark); border-radius: 12px; background: var(--parchment); }
    .q { margin: 0; font-weight: 700; }
    .hint { margin: -8px 0 0; font-size: 0.82rem; color: var(--muted); }
    .actions { display: flex; gap: 8px; }
    .error-text { margin: 0; }
  `,
})
export class ShelfDatesComponent implements OnInit {
  @Input({ required: true }) shelf: 'reading' | 'read' = 'read';
  @Input() publicationYear: number | null = null;
  // what the book already has (kept as the starting point)
  @Input() startValue: string | null = null;
  @Input() finishValue: string | null = null;
  @Input() busy = false;
  @Output() confirmed = new EventEmitter<ShelfDates>();
  @Output() cancelled = new EventEmitter<void>();

  readonly start = signal('');
  readonly finish = signal('');

  ngOnInit(): void {
    this.start.set(this.startValue ?? (this.shelf === 'reading' ? currentMonth() : ''));
    this.finish.set(this.shelf === 'read' ? this.finishValue ?? currentMonth() : '');
  }

  readonly problems = computed(() => {
    const out: string[] = [];
    const now = todayLocal();
    const check = (label: string, v: string, required: boolean) => {
      if (!v) { if (required) out.push(`Choose the month and the year (${label.toLowerCase()}).`); return; }
      if (/^\d{4}$/.test(v) || v.length < 7) { out.push(`${label}: please choose the month too.`); return; }
      if (this.publicationYear && Number(v.slice(0, 4)) < this.publicationYear) out.push(`${label} cannot be before the book came out (${this.publicationYear}).`);
      if (v > now.slice(0, v.length)) out.push(`${label} cannot be in the future.`);
    };
    check('Started', this.start(), this.shelf === 'reading');
    if (this.shelf === 'read') check('Finished', this.finish(), true);
    if (!out.length && this.shelf === 'read' && this.start() && compareLoose(this.finish(), this.start()) < 0) out.push('The finish date cannot be before the start date.');
    return out;
  });

  ok(): void {
    if (this.problems().length) return;
    this.confirmed.emit({ startDate: this.start() || null, finishDate: this.shelf === 'read' ? this.finish() : null });
  }
}
