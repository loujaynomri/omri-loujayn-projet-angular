import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { todayLocal } from './validators';

// "Partial" dates: a reader often only remembers the MONTH and the YEAR. A date is a text:
//   '' (none)  ·  '2026' (year only: not enough)  ·  '2026-03' (month and year)  ·  '2026-03-15' (exact day)

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// '2026-03' -> "March 2026"   '2026-03-15' -> "15 March 2026"   null -> ""
export function formatReadDate(v: string | null | undefined): string {
  const m = (v ?? '').match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
  if (!m) return '';
  const month = MONTHS[Number(m[2]) - 1];
  if (!month) return '';
  return m[3] ? `${Number(m[3])} ${month} ${m[1]}` : `${month} ${m[1]}`;
}

export const daysInMonth = (year: number, month: number): number => new Date(year, month, 0).getDate(); // month: 1..12

// Compares two partial dates at the coarser precision: '2026-03' and '2026-03-20' are the same month, so neither is "before" the other.
export function compareLoose(a: string, b: string): number {
  const len = Math.min(a.length, b.length);
  const x = a.slice(0, len); const y = b.slice(0, len);
  return x < y ? -1 : x > y ? 1 : 0;
}

// Validator for ONE date control: it needs a month (not only a year), not before the release year, not in the future.
export function readDateRange(minYear: () => number | null): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const v = (control.value ?? '') as string;
    if (!v) return null;
    if (/^\d{4}$/.test(v)) return { needMonth: true };
    const min = minYear();
    if (min && Number(v.slice(0, 4)) < min) return { beforeMin: true };
    if (v > todayLocal().slice(0, v.length)) return { afterMax: true };
    return null;
  };
}

// Validator for a form group: the finish cannot be before the start (compared loosely, see compareLoose).
export function readDateOrder(start: string, finish: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = (group.get(start)?.value ?? '') as string;
    const b = (group.get(finish)?.value ?? '') as string;
    return a.length >= 7 && b.length >= 7 && compareLoose(b, a) < 0 ? { dateOrder: true } : null;
  };
}

// The current month, 'YYYY-MM' (proposed by default when a book is put on the Read / Reading shelf)
export const currentMonth = (): string => todayLocal().slice(0, 7);
