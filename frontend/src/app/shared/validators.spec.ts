import { FormControl, FormGroup } from '@angular/forms';
import { fieldsMatch, passwordStrength, rangeOrder } from './validators';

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
