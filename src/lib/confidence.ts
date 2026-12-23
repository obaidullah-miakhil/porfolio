/**
 * The idea behind selective prediction, with made-up scans: a model that says
 * how sure it is can stay quiet when it isn't, and pass those scans on.
 */
export interface Scan {
  /** The model's score that this scan shows a bleed, 0 … 1. */
  score: number;
  /** Whether the model's answer matches the truth. */
  correct: boolean;
}

export const SCAN_COUNT = 300;

/** Deterministic, so the server and the browser draw the same scans. */
export function drawScans(seed: number): Scan[] {
  let state = (seed * 2654435761 + 1013904223) >>> 0;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: SCAN_COUNT }, () => {
    // Most answers come with high confidence, fewer sit in the middle
    const sure = Math.min(0.995, 0.5 + 0.5 * Math.pow(random(), 0.55));
    const saysBleed = random() < 0.42;
    // Honest confidence: when it is 80% sure, it is right 80% of the time
    return { score: saysBleed ? sure : 1 - sure, correct: random() < sure };
  });
}

/** How sure the model is of its own answer, 0.5 … 1. */
export const confidence = (scan: Scan) => Math.max(scan.score, 1 - scan.score);

export function tally(scans: Scan[], threshold: number) {
  const result = { answered: 0, wrong: 0, passed: 0, avoided: 0 };
  for (const scan of scans) {
    if (confidence(scan) >= threshold) {
      result.answered += 1;
      if (!scan.correct) result.wrong += 1;
    } else {
      result.passed += 1;
      if (!scan.correct) result.avoided += 1;
    }
  }
  return result;
}
