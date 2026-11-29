import { ArithmeticResult, isBetterArithmetic, nextArithmeticLevel } from './arithmetic';
import { CloudScore, normalizeAnswer, scoreCloud } from './cloud';
import { nextMemoryLevel } from './memory';
import { nextN } from './nback';
import { emptyStreak, recordPlay, Streak } from './streak';

export type GameId = 'cloud' | 'arithmetic' | 'memory' | 'nback';

/** これまでに出した雲の答えを覚えておく上限。古いものから忘れる。 */
export const CLOUD_HISTORY_LIMIT = 2000;

export type Records = {
  version: 1;
  streak: Streak;
  /** 次に遊ぶ段階。n-back では n。 */
  levels: { arithmetic: number; memory: number; nback: number };
  best: {
    cloud: { points: number } | null;
    /** 段階ごとの自己ベスト。キーは段階。 */
    arithmetic: Record<string, { correct: number; seconds: number }>;
    memory: Record<string, { moves: number }>;
    nback: Record<string, { accuracy: number }>;
  };
  /** これまでに出した雲の答え（normalizeAnswer の形）。 */
  cloudHistory: string[];
  plays: Record<GameId, number>;
};

export function emptyRecords(): Records {
  return {
    version: 1,
    streak: emptyStreak,
    levels: { arithmetic: 1, memory: 1, nback: 1 },
    best: { cloud: null, arithmetic: {}, memory: {}, nback: {} },
    cloudHistory: [],
    plays: { cloud: 0, arithmetic: 0, memory: 0, nback: 0 },
  };
}

export type GameResult =
  | { game: 'cloud'; answers: string[] }
  | ({ game: 'arithmetic' } & ArithmeticResult)
  | { game: 'memory'; level: number; moves: number }
  | { game: 'nback'; n: number; accuracy: number };

export type Outcome = {
  newBest: boolean;
  levelBefore: number;
  levelAfter: number;
  streak: number;
  /** 雲の連想のときだけ入る。 */
  cloudScore?: CloudScore;
};

/** 1 回遊んだ結果を記録に足す。記録は書き換えず、新しい記録を返す。 */
export function applyResult(
  records: Records,
  result: GameResult,
  today: string,
): { records: Records; outcome: Outcome } {
  const streak = recordPlay(records.streak, today);
  const plays = { ...records.plays, [result.game]: records.plays[result.game] + 1 };
  const base = { ...records, streak, plays };

  switch (result.game) {
    case 'cloud': {
      const history = new Set(records.cloudHistory);
      const cloudScore = scoreCloud(result.answers, history);
      const newBest = records.best.cloud === null || cloudScore.points > records.best.cloud.points;
      const added = result.answers.map(normalizeAnswer).filter((a) => a.length > 0 && !history.has(a));
      const cloudHistory = [...records.cloudHistory, ...new Set(added)].slice(-CLOUD_HISTORY_LIMIT);
      return {
        records: {
          ...base,
          cloudHistory,
          best: { ...records.best, cloud: newBest ? { points: cloudScore.points } : records.best.cloud },
        },
        outcome: { newBest, levelBefore: 1, levelAfter: 1, streak: streak.count, cloudScore },
      };
    }
    case 'arithmetic': {
      const key = String(result.level);
      const current = records.best.arithmetic[key];
      const newBest = isBetterArithmetic(
        result,
        current === undefined ? undefined : { ...current, level: result.level },
      );
      const levelAfter = nextArithmeticLevel(result);
      return {
        records: {
          ...base,
          levels: { ...records.levels, arithmetic: levelAfter },
          best: {
            ...records.best,
            arithmetic: newBest
              ? { ...records.best.arithmetic, [key]: { correct: result.correct, seconds: result.seconds } }
              : records.best.arithmetic,
          },
        },
        outcome: { newBest, levelBefore: result.level, levelAfter, streak: streak.count },
      };
    }
    case 'memory': {
      const key = String(result.level);
      const current = records.best.memory[key];
      const newBest = current === undefined || result.moves < current.moves;
      const levelAfter = nextMemoryLevel(result.level, result.moves);
      return {
        records: {
          ...base,
          levels: { ...records.levels, memory: levelAfter },
          best: {
            ...records.best,
            memory: newBest ? { ...records.best.memory, [key]: { moves: result.moves } } : records.best.memory,
          },
        },
        outcome: { newBest, levelBefore: result.level, levelAfter, streak: streak.count },
      };
    }
    case 'nback': {
      const key = String(result.n);
      const current = records.best.nback[key];
      const newBest = current === undefined || result.accuracy > current.accuracy;
      const levelAfter = nextN(result.n, result.accuracy);
      return {
        records: {
          ...base,
          levels: { ...records.levels, nback: levelAfter },
          best: {
            ...records.best,
            nback: newBest ? { ...records.best.nback, [key]: { accuracy: result.accuracy } } : records.best.nback,
          },
        },
        outcome: { newBest, levelBefore: result.n, levelAfter, streak: streak.count },
      };
    }
  }
}

/**
 * 保存した文字列を記録に戻す。形が合わないときは null を返す。
 * 呼び出し側は、null のときに保存済みの値を上書きしない。
 */
export function parseRecords(text: string | null): Records | null {
  if (text === null) {
    return emptyRecords();
  }
  try {
    const value: unknown = JSON.parse(text);
    if (isRecords(value)) {
      return value;
    }
  } catch {
    // 下で null を返す。
  }
  return null;
}

function isRecords(value: unknown): value is Records {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const v = value as Partial<Records>;
  return (
    v.version === 1 &&
    typeof v.streak?.count === 'number' &&
    typeof v.levels?.arithmetic === 'number' &&
    typeof v.levels?.memory === 'number' &&
    typeof v.levels?.nback === 'number' &&
    isObject(v.best) &&
    (v.best.cloud === null || typeof v.best.cloud?.points === 'number') &&
    isObject(v.best.arithmetic) &&
    isObject(v.best.memory) &&
    isObject(v.best.nback) &&
    Array.isArray(v.cloudHistory) &&
    GAME_IDS.every((game) => typeof v.plays?.[game] === 'number')
  );
}

const GAME_IDS: GameId[] = ['cloud', 'arithmetic', 'memory', 'nback'];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
