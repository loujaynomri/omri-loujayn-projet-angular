import { Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';
import { MONTHS, daysInMonth } from './partial-date';
import { todayLocal } from './validators';

// Month + year (+ the day, optional) for readers who do not remember the exact date.
// It works with a text: '' | '2026' | '2026-03' | '2026-03-15' (see partial-date.ts) and announces every change.
@Component({
  selector: 'app-month-year-picker',
  template: `
    <fieldset class="mdy">
      <legend>{{ label }}</legend>
      <div class="sels">
        <select class="input" aria-label="Month" (change)="setMonth($any($event.target).value)">
          <option value="" [selected]="!month()">Month</option>
          @for (m of months(); track m.n) { <option [value]="m.n" [selected]="m.n === month()">{{ m.name }}</option> }
        </select>
        <select class="input" aria-label="Year" (change)="setYear($any($event.target).value)">
          <option value="" [selected]="!year()">Year</option>
          @for (y of years(); track y) { <option [value]="y" [selected]="y === year()">{{ y }}</option> }
        </select>
        <select class="input" aria-label="Day (optional)" [disabled]="!month() || !year()" (change)="setDay($any($event.target).value)">
          <option value="" [selected]="!day()">Day (optional)</option>
          @for (d of days(); track d) { <option [value]="d" [selected]="d === day()">{{ d }}</option> }
        </select>
      </div>
      @if (year() || month() || day()) { <button type="button" class="clear" (click)="clear()">clear</button> }
    </fieldset>
  `,
  styles: `
    .mdy { border: 0; padding: 0; margin: 0; display: grid; gap: 4px; min-width: 0; }
    legend { font-size: 0.85rem; font-weight: 600; padding: 0; margin-bottom: 4px; }
    .sels { display: grid; grid-template-columns: 1.3fr 1fr 1.2fr; gap: 6px; }
    .input { padding: 8px 6px; min-width: 0; }
    .clear { justify-self: start; background: none; border: 0; color: var(--muted); font-size: 0.8rem; text-decoration: underline; cursor: pointer; padding: 0; }
    @media (max-width: 420px) { .sels { grid-template-columns: 1fr 1fr; } }
  `,
})
export class MonthYearPickerComponent {
  @Input() label = 'Date';
  // the release year of the book: no earlier year is offered
  @Input() minYear: number | null = null;
  @Input() set value(v: string | null | undefined) {
    const m = (v ?? '').match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/);
    this.year.set(m ? Number(m[1]) : 0);
    this.month.set(m && m[2] ? Number(m[2]) : 0);
    this.day.set(m && m[3] ? Number(m[3]) : 0);
  }
  @Output() valueChange = new EventEmitter<string>();

  readonly year = signal(0);
  readonly month = signal(0);
  readonly day = signal(0);

  private readonly now = new Date();
  readonly years = computed(() => {
    const last = Math.max(this.minYear ?? 1900, 1000);
    const out: number[] = [];
    for (let y = this.now.getFullYear(); y >= last; y--) out.push(y);
    if (this.year() && !out.includes(this.year())) out.push(this.year()); // keep an old value visible
    return out;
  });
  // no month in the future
  readonly months = computed(() => MONTHS.map((name, i) => ({ n: i + 1, name })).filter((m) => this.year() !== this.now.getFullYear() || m.n <= this.now.getMonth() + 1));
  readonly days = computed(() => {
    if (!this.year() || !this.month()) return [];
    let n = daysInMonth(this.year(), this.month());
    if (todayLocal().slice(0, 7) === `${this.year()}-${String(this.month()).padStart(2, '0')}`) n = Math.min(n, this.now.getDate());
    return Array.from({ length: n }, (_, i) => i + 1);
  });

  setYear(v: string): void { this.year.set(Number(v) || 0); this.fix(); this.emit(); }
  setMonth(v: string): void { this.month.set(Number(v) || 0); this.fix(); this.emit(); }
  setDay(v: string): void { this.day.set(Number(v) || 0); this.emit(); }
  clear(): void { this.year.set(0); this.month.set(0); this.day.set(0); this.emit(); }

  // a month or a day that does not exist (any more) after a change is dropped
  private fix(): void {
    if (this.month() && !this.months().some((m) => m.n === this.month())) this.month.set(0);
    if (!this.month() || !this.year() || (this.day() && !this.days().includes(this.day()))) this.day.set(0);
  }

  private emit(): void {
    const p = (n: number) => String(n).padStart(2, '0');
    if (!this.year()) { this.valueChange.emit(''); return; }
    if (!this.month()) { this.valueChange.emit(String(this.year())); return; }
    this.valueChange.emit(`${this.year()}-${p(this.month())}` + (this.day() ? `-${p(this.day())}` : ''));
  }
}
