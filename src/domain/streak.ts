import { daysBetween } from './dates';

export type Streak = {
  /** 続いている日数。 */
  count: number;
  /** 最後に遊んだ日（YYYY-MM-DD）。まだ遊んでいなければ null。 */
  lastPlayedOn: string | null;
};

export const emptyStreak: Streak = { count: 0, lastPlayedOn: null };

/**
 * 休んでも途切れない日数。1 日あけて遊んでも続き、2 日あけると 1 に戻る。
 * 例：月曜に遊び、水曜に遊ぶと続く。月曜の次が木曜なら 1 に戻る。
 */
const MAX_GAP_DAYS = 2;

/** today に 1 回遊んだ後の連続日数。 */
export function recordPlay(streak: Streak, today: string): Streak {
  if (streak.lastPlayedOn === null) {
    return { count: 1, lastPlayedOn: today };
  }
  const gap = daysBetween(streak.lastPlayedOn, today);
  if (gap <= 0) {
    // 同じ日に何回遊んでも 1 日と数える。時計が戻ったときも数えない。
    return streak;
  }
  if (gap <= MAX_GAP_DAYS) {
    return { count: streak.count + 1, lastPlayedOn: today };
  }
  return { count: 1, lastPlayedOn: today };
}

/** 今日の時点で表示する連続日数。途切れていれば 0。 */
export function currentStreak(streak: Streak, today: string): number {
  if (streak.lastPlayedOn === null) {
    return 0;
  }
  const gap = daysBetween(streak.lastPlayedOn, today);
  return gap <= MAX_GAP_DAYS ? streak.count : 0;
}
