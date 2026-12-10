import { FormControl, FormGroup } from '@angular/forms';
import { dateOrder, dateRange, fieldsMatch, passwordStrength, rangeOrder } from './validators';

describe('passwordStrength validator', () => {
  const check = (v: string) => passwordStrength(new FormControl(v));
  it('rejects short passwords, or without a letter or a digit', () => {
    expect(check('abc1')?.['passwordStrength']).toMatchObject({ tooShort: true });
    expect(check('12345678')?.['passwordStrength']).toMatchObject({ noLetter: true });
    expect(check('abcdefgh')?.['passwordStrength']).toMatchObject({ noDigit: true });
  });
  it('accepts a strong password', () => expect(check('Secret123')).toBeNull());
  it('ignores an empty value (required handles that)', () => expect(check('')).toBeNull());
});

describe('fieldsMatch validator', () => {
  const group = (a: string, b: string) => new FormGroup({ password: new FormControl(a), confirm: new FormControl(b) });
  it('flags different values', () => expect(fieldsMatch('password', 'confirm')(group('Secret123', 'Secret124'))).toEqual({ fieldsMismatch: true }));
  it('accepts equal values', () => expect(fieldsMatch('password', 'confirm')(group('Secret123', 'Secret123'))).toBeNull());
});

describe('rangeOrder validator', () => {
  const group = (a: number | null, b: number | null) => new FormGroup({ from: new FormControl(a), to: new FormControl(b) });
  it('flags a start after the end', () => expect(rangeOrder('from', 'to')(group(2020, 2000))).toEqual({ rangeOrder: true }));
  it('accepts a valid or incomplete range', () => {
    expect(rangeOrder('from', 'to')(group(2000, 2020))).toBeNull();
    expect(rangeOrder('from', 'to')(group(2000, null))).toBeNull();
  });
});

describe('dateOrder validator', () => {
  const group = (start: string, finish: string) => new FormGroup({ s: new FormControl(start), f: new FormControl(finish) }, { validators: dateOrder('s', 'f') });
  it('accepts a finish date after (or equal to) the start date', () => {
    expect(group('2026-11-01', '2026-11-20').valid).toBe(true);
    expect(group('2026-11-01', '2026-11-01').valid).toBe(true);
  });
  it('rejects a finish date before the start date', () => {
    expect(group('2026-11-20', '2026-11-01').hasError('dateOrder')).toBe(true);
  });
  it('accepts empty dates', () => {
    expect(group('', '').valid).toBe(true);
  });
});

describe('dateRange validator', () => {
  const check = (v: string) => dateRange('2012-01-01', '2026-12-08')(new FormControl(v));
  it('accepts a date inside the range', () => expect(check('2026-11-02')).toBeNull());
  it('rejects a date before the release year', () => expect(check('2011-12-31')).toEqual({ beforeMin: true }));
  it('rejects a date in the future', () => expect(check('2026-12-09')).toEqual({ afterMax: true }));
  it('accepts an empty date', () => expect(check('')).toBeNull());
});
