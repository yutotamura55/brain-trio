import { Random, randomInt } from './random';

export const MIN_N = 1;
export const MAX_N = 4;
/** 判定する（n 個前がある）刺激の数。 */
export const JUDGED_COUNT = 20;
const MATCH_RATE = 0.3;

export const NBACK_SYMBOLS = ['●', '▲', '■', '★', '◆', '♥'];

/** 長さ n + JUDGED_COUNT の刺激の並び。約 3 割が n 個前と同じになる。 */
export function makeSequence(n: number, random: Random): string[] {
  const sequence: string[] = [];
  for (let i = 0; i < n + JUDGED_COUNT; i++) {
    if (i >= n && random() < MATCH_RATE) {
      sequence.push(sequence[i - n]);
      continue;
    }
    const candidates = i >= n ? NBACK_SYMBOLS.filter((s) => s !== sequence[i - n]) : NBACK_SYMBOLS;
    sequence.push(candidates[randomInt(random, 0, candidates.length - 1)]);
  }
  return sequence;
}

export function isMatch(sequence: readonly string[], n: number, index: number): boolean {
  return index >= n && sequence[index] === sequence[index - n];
}

/**
 * 正答率。answeredSame[i] は、i 番目の刺激で「同じ」を押したか。
 * n 個前がない最初の n 個は数えない。
 */
export function accuracy(sequence: readonly string[], n: number, answeredSame: readonly boolean[]): number {
  let correct = 0;
  for (let i = n; i < sequence.length; i++) {
    if ((answeredSame[i] ?? false) === isMatch(sequence, n, i)) {
      correct++;
    }
  }
  return correct / (sequence.length - n);
}

/** 正答率 8 割以上で n を上げ、5 割未満で下げる。 */
export function nextN(n: number, rate: number): number {
  if (rate >= 0.8) {
    return Math.min(n + 1, MAX_N);
  }
  if (rate < 0.5) {
    return Math.max(n - 1, MIN_N);
  }
  return n;
}
