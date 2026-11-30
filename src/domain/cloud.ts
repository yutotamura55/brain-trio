import { Random } from './random';

export const CLOUD_SECONDS = 60;

/** 雲の形を作る円。位置と半径は、描く枠の幅を 1 とした割合。 */
export type Puff = { x: number; y: number; r: number };

/** 円を重ねた雲の形。毎回違う形になる。 */
export function makeCloud(random: Random): Puff[] {
  const count = 5 + Math.floor(random() * 6);
  const puffs: Puff[] = [];
  let x = 0.25 + random() * 0.1;
  let y = 0.5;
  for (let i = 0; i < count; i++) {
    const r = 0.08 + random() * 0.12;
    puffs.push({ x: clamp(x, r, 1 - r), y: clamp(y, r, 1 - r), r });
    x += (random() - 0.3) * 0.2;
    y += (random() - 0.5) * 0.25;
  }
  return puffs;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * 同じ答えかを比べるための形。前後の空白を除き、全角と半角、
 * カタカナとひらがな、英字の大小をそろえる。
 */
export function normalizeAnswer(text: string): string {
  return text
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

export type CloudScore = {
  /** 重ならない答えの数。 */
  answers: number;
  /** これまでに出していない答えの数。 */
  fresh: number;
  /** 点数。答え 1 つで 1 点、初めての答えはさらに 1 点。 */
  points: number;
};

export type CloudScoring = CloudScore & {
  /** これまでに出していない答え（normalizeAnswer の形）。記録に足す。 */
  freshAnswers: string[];
};

/** 答えの一覧を採点する。history はこれまでに出した答え（正規化した形）。 */
export function scoreCloud(answers: readonly string[], history: ReadonlySet<string>): CloudScoring {
  const unique = [...new Set(answers.map(normalizeAnswer).filter((a) => a.length > 0))];
  const freshAnswers = unique.filter((answer) => !history.has(answer));
  return {
    answers: unique.length,
    fresh: freshAnswers.length,
    points: unique.length + freshAnswers.length,
    freshAnswers,
  };
}
