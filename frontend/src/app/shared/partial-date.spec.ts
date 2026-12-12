import { FormControl, FormGroup } from '@angular/forms';
import { compareLoose, currentMonth, daysInMonth, formatReadDate, readDateOrder, readDateRange } from './partial-date';

describe('partial dates', () => {
  it('formats a month and an exact day', () => {
    expect(formatReadDate('2026-03')).toBe('March 2026');
    expect(formatReadDate('2026-03-15')).toBe('15 March 2026');
    expect(formatReadDate(null)).toBe('');
    expect(formatReadDate('nonsense')).toBe('');
  });

  it('counts the days of a month (leap years included)', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2025, 2)).toBe(28);
    expect(daysInMonth(2025, 4)).toBe(30);
  });

  it('compares at the coarser precision', () => {
    expect(compareLoose('2026-03', '2026-03-20')).toBe(0);
    expect(compareLoose('2026-02-28', '2026-03')).toBe(-1);
    expect(compareLoose('2026-05', '2026-03-31')).toBe(1);
  });

  it('refuses a year without a month, a date before the release year and a future month', () => {
    const v = readDateRange(() => 2000);
    expect(v(new FormControl('2020'))).toEqual({ needMonth: true });
    expect(v(new FormControl('1999-12'))).toEqual({ beforeMin: true });
    expect(v(new FormControl('2999-01'))).toEqual({ afterMax: true });
    expect(v(new FormControl(currentMonth()))).toBeNull();
    expect(v(new FormControl(''))).toBeNull();
  });

  it('refuses a finish month before the start month but accepts the same month', () => {
    const group = (s: string, f: string) => new FormGroup({ s: new FormControl(s), f: new FormControl(f) });
    const v = readDateOrder('s', 'f');
    expect(v(group('2026-04', '2026-03'))).toEqual({ dateOrder: true });
    expect(v(group('2026-03-20', '2026-03'))).toBeNull();
    expect(v(group('', '2026-03'))).toBeNull();
  });
});
