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