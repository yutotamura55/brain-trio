import { Random, randomInt, shuffle } from './random';

export const MIN_N = 1;
export const MAX_N = 4;
/** 判定する（n 個前がある）刺激の数。 */
export const JUDGED_COUNT = 20;
/** 判定する刺激のうち、n 個前と同じになる数。 */
export const MATCH_COUNT = 6;

export const NBACK_SYMBOLS = ['●', '▲', '■', '★', '◆', '♥'];

/** 長さ n + JUDGED_COUNT の刺激の並び。ちょうど MATCH_COUNT 個が n 個前と同じになる。 */
export function makeSequence(n: number, random: Random): string[] {
  const judged = Array.from({ length: JUDGED_COUNT }, (_, i) => i + n);
  const matchAt = new Set(shuffle(random, judged).slice(0, MATCH_COUNT));
  const sequence: string[] = [];
  for (let i = 0; i < n + JUDGED_COUNT; i++) {
    if (matchAt.has(i)) {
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

export type NBackScore = {
  /** 同じ番で「同じ」を押した数。 */
  hits: number;
  matches: number;
  /** 違う番で「同じ」を押した数。 */
  falseAlarms: number;
  nonMatches: number;
  /**
   * 同じ番で押せた割合と、違う番で押さなかった割合の平均（0〜1）。
   * 何も押さなくても、全部で押しても 0.5 になる。
   */
  score: number;
};

/** answeredSame[i] は、i 番目の刺激で「同じ」を押したか。最初の n 個は数えない。 */
export function scoreNBack(sequence: readonly string[], n: number, answeredSame: readonly boolean[]): NBackScore {
  let hits = 0;
  let matches = 0;
  let falseAlarms = 0;
  let nonMatches = 0;
  for (let i = n; i < sequence.length; i++) {
    const pressed = answeredSame[i] ?? false;
    if (isMatch(sequence, n, i)) {
      matches++;
      if (pressed) hits++;
    } else {
      nonMatches++;
      if (pressed) falseAlarms++;
    }
  }
  const hitRate = matches === 0 ? 1 : hits / matches;
  const rejectRate = nonMatches === 0 ? 1 : (nonMatches - falseAlarms) / nonMatches;
  return { hits, matches, falseAlarms, nonMatches, score: (hitRate + rejectRate) / 2 };
}

/** 得点 8 割以上で n を上げ、5 割未満で下げる。 */
export function nextN(n: number, score: number): number {
  if (score >= 0.8) {
    return Math.min(n + 1, MAX_N);
  }
  if (score < 0.5) {
    return Math.max(n - 1, MIN_N);
  }
  return n;
}
