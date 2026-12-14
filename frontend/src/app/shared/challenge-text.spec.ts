import { Challenge } from '../core/models';
import { challengeMessage, daysLeftText } from './challenge-text';

const base: Challenge = { year: 2026, goal: 40, read: 10, percent: 25, completed: false, daysLeft: 200, pace: { expected: 8, diff: 2 }, months: [], achievements: [], books: [], years: [2026] };

describe('challengeMessage', () => {
  it('asks for a goal when there is none', () => {
    expect(challengeMessage({ ...base, goal: null, pace: null }, 2026)).toContain('How many books');
    expect(challengeMessage({ ...base, year: 2024, goal: null, pace: null }, 2026)).toContain('did not set a goal');
  });
  it('celebrates a reached goal', () => {
    expect(challengeMessage({ ...base, read: 40, completed: true }, 2026)).toContain('Congrats');
  });
  it('tells if the reader is ahead, behind or on schedule', () => {
    expect(challengeMessage(base, 2026)).toBe("Great pace! You're 2 books ahead of schedule.");
    expect(challengeMessage({ ...base, pace: { expected: 9, diff: 1 } }, 2026)).toContain('1 book ahead');
    expect(challengeMessage({ ...base, pace: { expected: 12, diff: -2 } }, 2026)).toContain('2 books behind');
    expect(challengeMessage({ ...base, pace: { expected: 10, diff: 0 } }, 2026)).toBe("You're right on schedule.");
  });
  it('sums up a finished year and announces a future one', () => {
    expect(challengeMessage({ ...base, year: 2025, pace: null }, 2026)).toBe('You read 10 books out of 40 that year.');
    expect(challengeMessage({ ...base, year: 2027, pace: null, read: 0 }, 2026)).toContain('1 January');
  });
  it('writes the days left', () => {
    expect(daysLeftText({ ...base, daysLeft: 1 })).toBe('1 day left');
    expect(daysLeftText(base)).toBe('200 days left');
  });
});
