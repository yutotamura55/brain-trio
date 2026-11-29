import {
  isBetterArithmetic,
  makeProblems,
  MAX_ARITHMETIC_LEVEL,
  nextArithmeticLevel,
  PROBLEM_COUNT,
} from '../arithmetic';
import { makeCloud, normalizeAnswer, scoreCloud } from '../cloud';
import { closeMismatch, flip, isCleared, makeDeck, nextMemoryLevel, pairsFor, startMemory } from '../memory';
import { accuracy, isMatch, JUDGED_COUNT, makeSequence, nextN } from '../nback';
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

  it('組の数の 1.5 倍以下の手数で上がる', () => {
    expect(nextMemoryLevel(1, 9)).toBe(2);
    expect(nextMemoryLevel(1, 10)).toBe(1);
    expect(nextMemoryLevel(4, 1)).toBe(4);
  });
});

describe('n-back', () => {
  it('長さは n と判定の数の和で、同じ記号が含まれる', () => {
    const seq = makeSequence(2, seededRandom(5));
    expect(seq).toHaveLength(2 + JUDGED_COUNT);
    const matches = seq.filter((_, i) => isMatch(seq, 2, i)).length;
    expect(matches).toBeGreaterThan(0);
    expect(matches).toBeLessThan(JUDGED_COUNT);
  });

  it('正答率は、押したかどうかと一致した数の割合', () => {
    const seq = ['A', 'B', 'A', 'C', 'C'];
    // n = 2：判定するのは 2〜4 番目。一致するのは 2 番目だけ。
    expect(accuracy(seq, 2, [false, false, true, false, false])).toBe(1);
    expect(accuracy(seq, 2, [])).toBeCloseTo(2 / 3);
    expect(accuracy(seq, 2, [false, false, false, true, true])).toBe(0);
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
    expect(score).toEqual({ answers: 2, fresh: 1, points: 3 });
  });
});
