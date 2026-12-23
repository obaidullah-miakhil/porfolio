import assert from 'node:assert/strict';
import test from 'node:test';
import { confidence, drawScans, SCAN_COUNT, tally } from './confidence';

test('the same seed always draws the same scans', () => {
  assert.deepEqual(drawScans(4), drawScans(4));
  assert.notDeepEqual(drawScans(4), drawScans(5));
});

test('every scan is either answered or passed on, and mistakes only move', () => {
  const scans = drawScans(4);
  const mistakes = scans.filter((s) => !s.correct).length;
  let last = Infinity;
  for (let sure = 50; sure <= 99; sure++) {
    const { answered, wrong, passed, avoided } = tally(scans, sure / 100);
    assert.equal(answered + passed, SCAN_COUNT);
    assert.equal(wrong + avoided, mistakes);
    assert.ok(wrong <= last, 'asking for more certainty never adds mistakes');
    last = wrong;
  }
  assert.equal(tally(scans, 0.5).passed, 0);
});

test('the made-up model is honest about how sure it is', () => {
  const scans = Array.from({ length: 60 }, (_, i) => drawScans(i)).flat();
  for (const [from, to] of [[0.5, 0.7], [0.7, 0.85], [0.85, 1]]) {
    const group = scans.filter((s) => confidence(s) >= from && confidence(s) < to);
    const expected = group.reduce((sum, s) => sum + confidence(s), 0) / group.length;
    const actual = group.filter((s) => s.correct).length / group.length;
    assert.ok(Math.abs(expected - actual) < 0.02, `${from}–${to}: ${expected} vs ${actual}`);
  }
});
