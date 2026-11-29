import {
  ArithmeticResult,
  isBetterArithmetic,
  MAX_ARITHMETIC_LEVEL,
  nextArithmeticLevel,
  PROBLEM_COUNT,
} from './arithmetic';
import { CloudScore, scoreCloud } from './cloud';
import { MAX_MEMORY_LEVEL, nextMemoryLevel } from './memory';
import { MAX_N, nextN, NBackScore } from './nback';
import { emptyStreak, recordPlay, Streak } from './streak';

export type GameId = 'cloud' | 'arithmetic' | 'memory' | 'nback';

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
    nback: Record<string, { score: number }>;
  };
  /** これまでに出した雲の答え（normalizeAnswer の形）。 */
  /** これまでに出した雲の答え（normalizeAnswer の形）。「初めての答え」を判定するため、消さずに足していく。 */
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
  | { game: 'nback'; n: number; result: NBackScore };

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
      const { freshAnswers, ...cloudScore } = scoreCloud(result.answers, history);
      const newBest = records.best.cloud === null || cloudScore.points > records.best.cloud.points;
      const cloudHistory = [...records.cloudHistory, ...freshAnswers];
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
      const score = result.result.score;
      const newBest = current === undefined || score > current.score;
      const levelAfter = nextN(result.n, score);
      return {
        records: {
          ...base,
          levels: { ...records.levels, nback: levelAfter },
          best: {
            ...records.best,
            nback: newBest ? { ...records.best.nback, [key]: { score } } : records.best.nback,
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
    isCount(v.streak?.count) &&
    (v.streak.lastPlayedOn === null || isDateKey(v.streak.lastPlayedOn)) &&
    isLevel(v.levels?.arithmetic, MAX_ARITHMETIC_LEVEL) &&
    isLevel(v.levels.memory, MAX_MEMORY_LEVEL) &&
    isLevel(v.levels.nback, MAX_N) &&
    isObject(v.best) &&
    (v.best.cloud === null || isCount(v.best.cloud?.points)) &&
    entriesAre(
      v.best.arithmetic,
      (b) =>
        isCount(b.correct) && (b.correct as number) <= PROBLEM_COUNT && isFiniteNumber(b.seconds) && b.seconds >= 0,
    ) &&
    entriesAre(v.best.memory, (b) => isCount(b.moves)) &&
    entriesAre(v.best.nback, (b) => isFiniteNumber(b.score) && b.score >= 0 && b.score <= 1) &&
    Array.isArray(v.cloudHistory) &&
    v.cloudHistory.every((a) => typeof a === 'string') &&
    GAME_IDS.every((game) => isCount(v.plays?.[game]))
  );
}

const GAME_IDS: GameId[] = ['cloud', 'arithmetic', 'memory', 'nback'];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

function isLevel(value: unknown, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= max;
}

/** 実在する暦日の YYYY-MM-DD か。 */
function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function entriesAre(value: unknown, check: (entry: Record<string, unknown>) => boolean): boolean {
  return isObject(value) && Object.values(value).every((entry) => isObject(entry) && check(entry));
}
