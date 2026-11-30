import { render, screen } from '@testing-library/react-native';

import { emptyRecords } from '../../domain/records';
import { ResultScreen } from '../ResultScreen';

const nback = { hits: 5, matches: 6, falseAlarms: 0, nonMatches: 14, score: 11 / 12 };

function show(levelBefore: number, levelAfter: number) {
  const records = { ...emptyRecords(), best: { ...emptyRecords().best, nback: { '1': { score: 1 } } } };
  return render(
    <ResultScreen
      result={{ game: 'nback', n: levelBefore, result: nback }}
      outcome={{ newBest: false, levelBefore, levelAfter, streak: 1 }}
      records={records}
      saveFailed={false}
      onAgain={() => {}}
      onHome={() => {}}
    />,
  );
}

describe('ResultScreen（n-back）', () => {
  it('得点、見つけた数、自己ベスト、上がった n を出す', async () => {
    await show(1, 2);
    expect(screen.getByText('得点 92%')).toBeTruthy();
    expect(screen.getByText('「同じ」を見つけた 5 / 6 回')).toBeTruthy();
    expect(screen.getByText('n = 1 の自己ベスト 得点 100%')).toBeTruthy();
    expect(screen.getByText('n が 2 に上がりました！')).toBeTruthy();
  });

  it('n が変わらないときは「次も n = 1 です。」と出す', async () => {
    await show(1, 1);
    expect(screen.getByText('次も n = 1 です。')).toBeTruthy();
  });
});
