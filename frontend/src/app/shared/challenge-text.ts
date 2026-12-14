import { Challenge } from '../core/models';

const books = (n: number) => `${n} ${n === 1 ? 'book' : 'books'}`;

// The sentence under the title of the challenge card: it depends on the goal, the pace and the year.
export function challengeMessage(c: Challenge, thisYear = new Date().getFullYear()): string {
  if (c.goal === null) return c.year < thisYear ? `You did not set a goal for ${c.year}.` : `How many books do you want to read in ${c.year}?`;
  if (c.completed) return "Congrats! You've reached your goal.";
  if (c.year < thisYear) return `You read ${books(c.read)} out of ${c.goal} that year.`;
  if (c.year > thisYear) return 'Your goal is set. It starts on 1 January.';
  const diff = c.pace?.diff ?? 0;
  if (diff > 0) return `Great pace! You're ${books(diff)} ahead of schedule.`;
  if (diff < 0) return `You're ${books(-diff)} behind schedule. A short one might help.`;
  return "You're right on schedule.";
}

export function daysLeftText(c: Challenge): string {
  return c.daysLeft === 1 ? '1 day left' : `${c.daysLeft} days left`;
}
