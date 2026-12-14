import { describe, expect, it } from 'vitest';
import { formKind, luckWord, runWord, sideOf } from './words.ts';

describe('words', () => {
  it('names luck by its distance from average, both ways', () => {
    expect([1, 0.5, 0.3, 0, -0.3, -0.5, -1].map((l) => luckWord(l, 5))).toEqual([
      'Very lucky', 'Lucky', 'Average', 'Average', 'Average', 'Unlucky', 'Very unlucky',
    ]);
  });
  it('means the same whatever the form window', () => {
    expect(luckWord(2, 10)).toBe(luckWord(1, 5));
    expect(sideOf(-0.5, 10)).toBe('even');
  });
  it('calls up to 4 of 15 bad form and 10 of 15 great', () => {
    expect([0, 4, 5, 9, 10, 15].map((p) => formKind(p, 5))).toEqual(['bad', 'bad', 'okay', 'okay', 'great', 'great']);
  });
  it('needs more to call a short run of games easy', () => {
    expect([2, 1, 0.5, -1, -2].map((l) => runWord(l, 5))).toEqual(['Very easy', 'Easy', 'Average', 'Hard', 'Very hard']);
  });
});
