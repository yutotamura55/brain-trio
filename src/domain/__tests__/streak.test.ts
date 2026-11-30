import { daysBetween, localDateKey } from '../dates';
import { currentStreak, emptyStreak, recordPlay } from '../streak';

describe('dates', () => {
  it('端末の時刻帯の日付で数える', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('月と年をまたいだ差を数える', () => {
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1);
  });
});

describe('streak', () => {
  it('初めて遊ぶと 1 日', () => {
    expect(recordPlay(emptyStreak, '2026-11-02')).toEqual({ count: 1, lastPlayedOn: '2026-11-02' });
  });

  it('同じ日に何回遊んでも増えない', () => {
    const once = recordPlay(emptyStreak, '2026-11-02');
    expect(recordPlay(once, '2026-11-02')).toEqual(once);
  });

  it('次の日に遊ぶと増える', () => {
    const s = recordPlay(recordPlay(emptyStreak, '2026-11-02'), '2026-11-03');
    expect(s.count).toBe(2);
  });

  it('1 日あけて遊んでも続く', () => {
    const s = recordPlay(recordPlay(emptyStreak, '2026-11-02'), '2026-11-04');
    expect(s.count).toBe(2);
  });

  it('2 日あけると 1 に戻る', () => {
    const s = recordPlay(recordPlay(emptyStreak, '2026-11-02'), '2026-11-05');
    expect(s).toEqual({ count: 1, lastPlayedOn: '2026-11-05' });
  });

  it('時計が戻っても数えない', () => {
    const s = recordPlay(emptyStreak, '2026-11-05');
    expect(recordPlay(s, '2026-11-04')).toEqual(s);
  });

  it('表示は、途切れた後は 0 にする', () => {
    const s = recordPlay(emptyStreak, '2026-11-02');
    expect(currentStreak(s, '2026-11-04')).toBe(1);
    expect(currentStreak(s, '2026-11-05')).toBe(0);
    expect(currentStreak(emptyStreak, '2026-11-05')).toBe(0);
  });
});
