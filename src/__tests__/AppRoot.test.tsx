import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { AppRoot } from '../AppRoot';
import { makeDeck } from '../domain/memory';
import { seededRandom } from '../domain/random';
import { memoryStorage } from '../storage/recordsStore';
import { MISMATCH_MS } from '../ui/games/MemoryGame';

const NOW = new Date(2026, 10, 2, 9, 0).getTime();

describe('AppRoot', () => {
  it('神経衰弱を最後まで遊ぶと記録が保存され、開き直しても残る', async () => {
    const storage = memoryStorage();
    const view = await render(<AppRoot storage={storage} random={seededRandom(42)} now={() => NOW} />);
    await fireEvent.press(await screen.findByLabelText('神経衰弱'));

    // 画面が最初に使う乱数はカードの並びなので、同じ種で並びを再現できる。
    const deck = makeDeck(1, seededRandom(42));
    const cards = screen.getAllByLabelText('伏せたカード');
    expect(cards).toHaveLength(deck.length);
    const done = new Set<number>();
    for (let i = 0; i < deck.length; i++) {
      if (done.has(i)) continue;
      const j = deck.findIndex((c, k) => k !== i && c.symbol === deck[i].symbol);
      await fireEvent.press(cards[i]);
      await fireEvent.press(cards[j]);
      done.add(i).add(j);
    }

    expect(await screen.findByText('6 手でそろえました')).toBeTruthy();
    expect(screen.getByText('🎉 自己ベスト更新！')).toBeTruthy();
    expect(screen.getByText('段階が 2 に上がりました！')).toBeTruthy();
    await act(async () => {});
    expect(JSON.parse(storage.data['records.v1']).levels.memory).toBe(2);

    await view.unmount();
    await render(<AppRoot storage={storage} random={seededRandom(1)} now={() => NOW} />);
    expect(await screen.findByText('段階 2')).toBeTruthy();
    expect(screen.getByText('🔥 1 日')).toBeTruthy();
  });

  it('組にならなかったカードは少し後に伏せる', async () => {
    jest.useFakeTimers();
    try {
      await render(<AppRoot storage={memoryStorage()} random={seededRandom(42)} now={() => NOW} />);
      await fireEvent.press(await screen.findByLabelText('神経衰弱'));
      const deck = makeDeck(1, seededRandom(42));
      const other = deck.findIndex((c) => c.symbol !== deck[0].symbol);
      const cards = screen.getAllByLabelText('伏せたカード');
      await fireEvent.press(cards[0]);
      await fireEvent.press(cards[other]);
      expect(screen.getAllByLabelText('伏せたカード')).toHaveLength(deck.length - 2);
      await act(() => jest.advanceTimersByTime(MISMATCH_MS));
      expect(screen.getAllByLabelText('伏せたカード')).toHaveLength(deck.length);
    } finally {
      jest.useRealTimers();
    }
  });

  it('記録を読めないときは遊ぶ画面を開かず、保存した値を上書きしない', async () => {
    const storage = memoryStorage({ 'records.v1': '{broken' });
    await render(<AppRoot storage={storage} random={seededRandom(1)} now={() => NOW} />);
    expect(await screen.findByText(/記録を読み込めませんでした/)).toBeTruthy();
    expect(screen.queryByLabelText('神経衰弱')).toBeNull();
    expect(storage.data['records.v1']).toBe('{broken');
  });
});
