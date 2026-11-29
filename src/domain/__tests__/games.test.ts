import {
  isBetterArithmetic,
  makeProblems,
  MAX_ARITHMETIC_LEVEL,
  nextArithmeticLevel,
  PROBLEM_COUNT,
} from '../arithmetic';
import { makeCloud, normalizeAnswer, scoreCloud } from '../cloud';
import { closeMismatch, flip, isCleared, makeDeck, nextMemoryLevel, pairsFor, startMemory } from '../memory';
import { isMatch, JUDGED_COUNT, makeSequence, MATCH_COUNT, nextN, scoreNBack } from '../nback';
import { seededRandom, shuffle } from '../random';

describe('random', () => {
  it('同じ種なら同じ並び', () => {
    const a = seededRandom(1);
    const b = seededRandom(1);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('shuffle は要素を変えない', () => {
    expect(shuffle(seededRandom(3), [1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  });
});

describe('arithmetic', () => {
  it.each([1, 2, 3, 4, 5])('段階 %i の 20 問は答えが合い、0 以上', (level) => {
    const problems = makeProblems(level, seededRandom(level));
    expect(problems).toHaveLength(PROBLEM_COUNT);
    for (const p of problems) {
      const expected = p.operator === '+' ? p.left + p.right : p.operator === '-' ? p.left - p.right : p.left * p.right;
      expect(p.answer).toBe(expected);
      expect(p.answer).toBeGreaterThanOrEqual(0);
    }
  });

  it('段階 1 には掛け算がない', () => {
    expect(makeProblems(1, seededRandom(9)).some((p) => p.operator === '×')).toBe(false);
  });

  it('全問正解で時間内なら上がり、上限で止まる', () => {
    expect(nextArithmeticLevel({ level: 1, correct: 20, seconds: 40 })).toBe(2);
    expect(nextArithmeticLevel({ level: 1, correct: 20, seconds: 41 })).toBe(1);
    expect(nextArithmeticLevel({ level: 1, correct: 19, seconds: 10 })).toBe(1);
    expect(nextArithmeticLevel({ level: MAX_ARITHMETIC_LEVEL, correct: 20, seconds: 1 })).toBe(MAX_ARITHMETIC_LEVEL);
  });

  it('自己ベストは正答数、次に時間で比べる', () => {
    const best = { level: 1, correct: 18, seconds: 30 };
    expect(isBetterArithmetic({ level: 1, correct: 19, seconds: 60 }, best)).toBe(true);
    expect(isBetterArithmetic({ level: 1, correct: 18, seconds: 29 }, best)).toBe(true);
    expect(isBetterArithmetic({ level: 1, correct: 18, seconds: 30 }, best)).toBe(false);
    expect(isBetterArithmetic(best, undefined)).toBe(true);
  });
});

describe('memory', () => {
  it('段階ごとの組の数のカードを作る', () => {
    for (const level of [1, 2, 3, 4]) {
      const deck = makeDeck(level, seededRandom(level));
      expect(deck).toHaveLength(pairsFor(level) * 2);
      const counts = new Map<string, number>();
      deck.forEach((c) => counts.set(c.symbol, (counts.get(c.symbol) ?? 0) + 1));
      expect([...counts.values()].every((n) => n === 2)).toBe(true);
    }
  });

  it('組になれば残り、ならなければ伏せるまで次をめくれない', () => {
    const deck = [
      { id: 0, symbol: 'A' },
      { id: 1, symbol: 'B' },
      { id: 2, symbol: 'A' },
      { id: 3, symbol: 'B' },
    ];
    let s = startMemory(deck);
    s = flip(s, 0);
    s = flip(s, 1);
    expect(s.moves).toBe(1);
    expect(flip(s, 2)).toBe(s);
    s = closeMismatch(s);
    expect(s.faceUp).toEqual([]);
    s = flip(flip(s, 0), 2);
    expect(s.matched).toEqual([0, 2]);
    expect(flip(s, 0)).toBe(s);
    s = flip(flip(s, 1), 3);
    expect(isCleared(s)).toBe(true);
    expect(s.moves).toBe(3);
  });

  it('同じカードを 2 回めくっても 1 手にしない', () => {
    const s = flip(startMemory(makeDeck(1, seededRandom(1))), 0);
    expect(flip(s, 0)).toBe(s);
  });

  it('組の数の 2 倍以下の手数で上がる', () => {
    expect(nextMemoryLevel(1, 12)).toBe(2);
    expect(nextMemoryLevel(1, 13)).toBe(1);
    expect(nextMemoryLevel(4, 1)).toBe(4);
  });
});

describe('n-back', () => {
  it.each([1, 2, 3, 4])('n = %i の並びは、長さが n と判定の数の和で、同じ番がちょうど決めた数ある', (n) => {
    for (let seed = 1; seed <= 20; seed++) {
      const seq = makeSequence(n, seededRandom(seed));
      expect(seq).toHaveLength(n + JUDGED_COUNT);
      expect(seq.filter((_, i) => isMatch(seq, n, i))).toHaveLength(MATCH_COUNT);
    }
  });

  it('得点は、同じ番で押せた割合と、違う番で押さなかった割合の平均', () => {
    const seq = ['A', 'B', 'A', 'C', 'C'];
    // n = 2：判定するのは 2〜4 番目。同じなのは 2 番目だけ。
    expect(scoreNBack(seq, 2, [false, false, true, false, false])).toEqual({
      hits: 1,
      matches: 1,
      falseAlarms: 0,
      nonMatches: 2,
      score: 1,
    });
    expect(scoreNBack(seq, 2, [false, false, false, true, true]).score).toBe(0);
    expect(scoreNBack(seq, 2, [false, false, true, true, false]).score).toBe(0.75);
  });

  it('何も押さなくても、毎回押しても、n は上がらない', () => {
    const seq = makeSequence(1, seededRandom(3));
    const never = scoreNBack(seq, 1, []);
    const always = scoreNBack(
      seq,
      1,
      seq.map(() => true),
    );
    expect(never.score).toBe(0.5);
    expect(always.score).toBe(0.5);
    expect(nextN(1, never.score)).toBe(1);
    expect(nextN(1, always.score)).toBe(1);
  });

  it('8 割以上で上がり、5 割未満で下がる', () => {
    expect(nextN(1, 0.8)).toBe(2);
    expect(nextN(2, 0.79)).toBe(2);
    expect(nextN(2, 0.49)).toBe(1);
    expect(nextN(1, 0)).toBe(1);
    expect(nextN(4, 1)).toBe(4);
  });
});

describe('cloud', () => {
  it('雲の円は枠の中に収まる', () => {
    for (let seed = 0; seed < 20; seed++) {
      for (const p of makeCloud(seededRandom(seed))) {
        expect(p.x - p.r).toBeGreaterThanOrEqual(0);
        expect(p.x + p.r).toBeLessThanOrEqual(1);
        expect(p.y - p.r).toBeGreaterThanOrEqual(0);
        expect(p.y + p.r).toBeLessThanOrEqual(1);
      }
    }
  });

  it('全角・カタカナ・大文字をそろえる', () => {
    expect(normalizeAnswer(' ヒツジ ')).toBe('ひつじ');
    expect(normalizeAnswer('ＵＦＯ')).toBe('ufo');
  });

  it('重なる答えは 1 つと数え、初めての答えに 1 点足す', () => {
    const score = scoreCloud(['ひつじ', 'ヒツジ', '船', ' '], new Set(['船']));
    expect(score).toEqual({ answers: 2, fresh: 1, points: 3, freshAnswers: ['ひつじ'] });
  });
});
