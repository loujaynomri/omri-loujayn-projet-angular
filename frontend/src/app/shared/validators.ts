import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Custom validator 1: a password needs at least 8 characters, one letter and one digit.
export const passwordStrength: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = (control.value ?? '') as string;
  if (!value) return null; // "required" is handled by Validators.required
  const problems = {
    tooShort: value.length < 8,
    noLetter: !/[A-Za-z]/.test(value),
    noDigit: !/\d/.test(value),
  };
  return Object.values(problems).some(Boolean) ? { passwordStrength: problems } : null;
};

// Custom validator 2 (on a whole form group): two fields must contain the same value.
export function fieldsMatch(first: string, second: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(first)?.value;
    const b = group.get(second)?.value;
    return a && b && a !== b ? { fieldsMismatch: true } : null;
  };
}

// Custom validator 3 (on a whole form group): "from" must not be greater than "to".
export function rangeOrder(from: string, to: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(from)?.value;
    const b = group.get(to)?.value;
    return typeof a === 'number' && typeof b === 'number' && a > b ? { rangeOrder: true } : null;
  };
}

// Custom validator 4 (on a whole form group): the finish date cannot be before the start date.
// Dates from <input type="date"> are 'YYYY-MM-DD' strings, so comparing them as text is correct.
export function dateOrder(start: string, finish: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(start)?.value as string | null;
    const b = group.get(finish)?.value as string | null;
    return a && b && b < a ? { dateOrder: true } : null;
  };
}

// Local date as 'YYYY-MM-DD' (not toISOString(), which uses UTC and can be off by one day)
export function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Custom validator 5 (on one date control): not before `min` and not after `max` ('YYYY-MM-DD' strings).
export function dateRange(min: string | null, max: string | null): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const v = control.value as string | null;
    if (!v) return null;
    if (min && v < min) return { beforeMin: true };
    if (max && v > max) return { afterMax: true };
    return null;
  };
}

// Custom validator 6 (on one text control): empty is fine, otherwise it must be an http(s) link (optional cover picture).
export const optionalHttpUrl: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = ((control.value ?? '') as string).trim();
  if (!value) return null;
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:' ? null : { notHttpUrl: true };
  } catch {
    return { notHttpUrl: true };
  }
};
