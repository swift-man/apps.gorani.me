import { expect, test } from 'vitest';
import {
  progress,
  journeyProgress,
  productProgress,
  flowingProgress,
  bookAnswerVisible,
  galleryIndex,
  typedWord,
} from '../src/scripts/scroll-scenes';

test('gallery moves from icon to nearest screenshot and back', () => {
  expect([0, 0.12, 0.13, 0.5, 1, 0].map((t) => galleryIndex(t, 3))).toEqual([-1, -1, 0, 1, 2, -1]);
  expect(galleryIndex(1, 1)).toBe(0);
});

test('typing follows the localized key count in both directions', () => {
  expect([0, 0.4, 1, 0.4].map((t) => typedWord(t, [...'달빛']))).toEqual(['', '달', '달빛', '달']);
  expect(typedWord(0.4, [...'MOON'])).toBe('MO');
});

test('book answer is announced at full opacity and hidden on rewind', () => {
  expect([0.97, 0.975, 0.9799, 0.98, 0.99, 1, 0.97].map(bookAnswerVisible)).toEqual([
    false,
    false,
    false,
    true,
    true,
    true,
    false,
  ]);
});

test('flowing previews clamp and reverse even in short windows', () => {
  expect([900, 310, -90, 310].map((top) => flowingProgress(top, 300, 800, 0))).toEqual([0, 0.5, 1, 0.5]);
  expect(flowingProgress(0, 300, 60, 71)).toBe(0);
});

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
