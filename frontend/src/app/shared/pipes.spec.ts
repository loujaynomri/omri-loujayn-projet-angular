import { CompactNumberPipe, RatingLabelPipe } from './pipes';

describe('RatingLabelPipe', () => {
  const pipe = new RatingLabelPipe();
  it('turns a rating into words', () => {
    expect(pipe.transform(null)).toBe('Not rated yet');
    expect(pipe.transform(4.7)).toBe('Outstanding');
    expect(pipe.transform(4.2)).toBe('Loved it');
    expect(pipe.transform(3.6)).toBe('Liked it');
    expect(pipe.transform(2.9)).toBe('Mixed feelings');
  });
});

describe('CompactNumberPipe', () => {
  const pipe = new CompactNumberPipe();
  it('shortens big numbers', () => {
    expect(pipe.transform(4942365)).toBe('4.9M');
    expect(pipe.transform(950)).toBe('950');
    expect(pipe.transform(null)).toBe('');
  });
});
