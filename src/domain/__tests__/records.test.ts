import { applyResult, CLOUD_HISTORY_LIMIT, emptyRecords, parseRecords } from '../records';

describe('applyResult', () => {
  it('遊ぶと回数と連続日数が増え、元の記録は変えない', () => {
    const before = emptyRecords();
    const { records, outcome } = applyResult(before, { game: 'memory', level: 1, moves: 12 }, '2026-11-02');
    expect(records.plays.memory).toBe(1);
    expect(records.streak).toEqual({ count: 1, lastPlayedOn: '2026-11-02' });
    expect(outcome.streak).toBe(1);
    expect(before.plays.memory).toBe(0);
  });

  it('暗算は段階ごとに自己ベストを持ち、条件を満たすと段階が上がる', () => {
    let r = emptyRecords();
    const first = applyResult(r, { game: 'arithmetic', level: 1, correct: 20, seconds: 35 }, '2026-11-02');
    expect(first.outcome).toMatchObject({ newBest: true, levelBefore: 1, levelAfter: 2 });
    r = first.records;
    expect(r.levels.arithmetic).toBe(2);
    const second = applyResult(r, { game: 'arithmetic', level: 2, correct: 15, seconds: 80 }, '2026-11-02');
    expect(second.outcome.newBest).toBe(true);
    expect(second.records.best.arithmetic).toEqual({
      '1': { correct: 20, seconds: 35 },
      '2': { correct: 15, seconds: 80 },
    });
    const worse = applyResult(second.records, { game: 'arithmetic', level: 2, correct: 14, seconds: 10 }, '2026-11-02');
    expect(worse.outcome.newBest).toBe(false);
    expect(worse.records.best.arithmetic['2']).toEqual({ correct: 15, seconds: 80 });
  });

  it('神経衰弱は少ない手数が自己ベスト', () => {
    const a = applyResult(emptyRecords(), { game: 'memory', level: 1, moves: 12 }, '2026-11-02');
    const b = applyResult(a.records, { game: 'memory', level: 1, moves: 14 }, '2026-11-02');
    expect(b.outcome.newBest).toBe(false);
    const c = applyResult(b.records, { game: 'memory', level: 1, moves: 9 }, '2026-11-02');
    expect(c.outcome).toMatchObject({ newBest: true, levelAfter: 2 });
  });

  it('n-back は得点で n が変わる', () => {
    const a = applyResult(
      emptyRecords(),
      { game: 'nback', n: 1, result: { hits: 0, matches: 6, falseAlarms: 0, nonMatches: 14, score: 0.9 } },
      '2026-11-02',
    );
    expect(a.records.levels.nback).toBe(2);
    const b = applyResult(
      a.records,
      { game: 'nback', n: 2, result: { hits: 0, matches: 6, falseAlarms: 0, nonMatches: 14, score: 0.3 } },
      '2026-11-02',
    );
    expect(b.outcome).toMatchObject({ levelBefore: 2, levelAfter: 1, newBest: true });
  });

  it('雲の連想は、前に出した答えを覚えて次の採点に使う', () => {
    const a = applyResult(emptyRecords(), { game: 'cloud', answers: ['ひつじ', '船'] }, '2026-11-02');
    expect(a.outcome.cloudScore).toEqual({ answers: 2, fresh: 2, points: 4 });
    expect(a.records.cloudHistory).toEqual(['ひつじ', '船']);
    const b = applyResult(a.records, { game: 'cloud', answers: ['ヒツジ', 'くじら'] }, '2026-11-03');
    expect(b.outcome.cloudScore).toEqual({ answers: 2, fresh: 1, points: 3 });
    expect(b.outcome.newBest).toBe(false);
    expect(b.records.cloudHistory).toEqual(['ひつじ', '船', 'くじら']);
  });

  it('雲の答えの記録は上限で古いものから消す', () => {
    const r = { ...emptyRecords(), cloudHistory: Array.from({ length: CLOUD_HISTORY_LIMIT }, (_, i) => `a${i}`) };
    const { records } = applyResult(r, { game: 'cloud', answers: ['新しい'] }, '2026-11-02');
    expect(records.cloudHistory).toHaveLength(CLOUD_HISTORY_LIMIT);
    expect(records.cloudHistory[0]).toBe('a1');
    expect(records.cloudHistory.at(-1)).toBe('新しい');
  });
});

describe('parseRecords', () => {
  it('保存がなければ空の記録', () => {
    expect(parseRecords(null)).toEqual(emptyRecords());
  });

  it('保存した記録を戻す', () => {
    const { records } = applyResult(emptyRecords(), { game: 'memory', level: 1, moves: 12 }, '2026-11-02');
    expect(parseRecords(JSON.stringify(records))).toEqual(records);
  });

  it('壊れた値や形の違う値は null にする', () => {
    expect(parseRecords('{')).toBeNull();
    expect(parseRecords('{"version":2}')).toBeNull();
    expect(parseRecords('[]')).toBeNull();
    const { best, ...withoutBest } = emptyRecords();
    expect(best).toBeDefined();
    expect(parseRecords(JSON.stringify(withoutBest))).toBeNull();
    const missingPlay = { ...emptyRecords(), plays: { cloud: 0, arithmetic: 0, memory: 0 } };
    expect(parseRecords(JSON.stringify(missingPlay))).toBeNull();
  });
});
