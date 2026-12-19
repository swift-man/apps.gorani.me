import { expect, test } from 'vitest';
import { progress, journeyProgress, productProgress } from '../src/scripts/scroll-scenes';

test('product preview spans the actual sticky distance in either direction', () => {
  expect([100, 71, -729, -1529, -1729, -729].map((top) => productProgress(top, 2329, 729, 71))).toEqual([
    0, 0, 0.5, 1, 1, 0.5,
  ]);
});

test('hero zoom starts below the header and stops at full size', () => {
  expect(progress(71, 1200, 800, true)).toBe(0);
  expect(progress(-113, 1200, 800, true)).toBeCloseTo(0.5);
  expect(progress(-800, 1200, 800, true)).toBe(1);
});
test('chapter progress is reversible and clamps outside the viewport', () => {
  expect([900, 420, 160, -300, 420].map((top) => progress(top, 800, 800, false))).toEqual([0, 0.5, 1, 1, 0.5]);
  expect(progress(460, 300, 800, false)).toBeCloseTo(0.5);
  expect(progress(460, 56, 800, false)).toBeCloseTo(0.5);
  expect(progress(0, 50, 800, false)).toBe(1);
});

test('camera travels over one hero hold and reverses', () => {
  expect([71, -269, -609, -1000, -269].map((top) => journeyProgress(top, 800))).toEqual([0, 0.5, 1, 1, 0.5]);
});
