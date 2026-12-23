import assert from 'node:assert/strict';
import test from 'node:test';
import { BEST_SLICE, cut, hasBleed, SLICES, WEIGHTS } from './headscan';

const slices = Array.from({ length: SLICES }, (_, i) => i);

test('the bleed shows in a few neighbouring slices, inside the brain', () => {
  const found = slices.filter(hasBleed);
  assert.ok(found.length >= 5 && found.length <= 8, `${found.length} slices`);
  assert.equal(found[found.length - 1] - found[0], found.length - 1);
  for (const i of found) {
    const { bleed, brain } = cut(i);
    const reach = Math.max(...brain.map(([x]) => x));
    for (const [x] of bleed!) assert.ok(x < reach && x > 0.02);
  }
});

test('the weights add up, and point at the bleed', () => {
  const total = WEIGHTS.reduce((sum, w) => sum + w, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
  assert.ok(hasBleed(BEST_SLICE));
  const onBleed = slices.filter(hasBleed).reduce((sum, i) => sum + WEIGHTS[i], 0);
  assert.ok(onBleed > 0.6, `only ${onBleed.toFixed(2)} on the bleed`);
});
