import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { AppRoot } from '../AppRoot';
import { makeProblems } from '../domain/arithmetic';
import { CLOUD_SECONDS } from '../domain/cloud';
import { makeDeck } from '../domain/memory';
import { seededRandom } from '../domain/random';
import { KeyValueStorage, memoryStorage } from '../storage/recordsStore';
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

  it('暗算 20 問を全部正しく答えると、かかった秒数と段階が出る', async () => {
    let clock = NOW;
    await render(<AppRoot storage={memoryStorage()} random={seededRandom(7)} now={() => clock} />);
    await fireEvent.press(await screen.findByLabelText('暗算 20 問'));
    await fireEvent.press(screen.getByText('スタート'));
    for (const problem of makeProblems(1, seededRandom(7))) {
      for (const digit of String(problem.answer)) {
        await fireEvent.press(screen.getByLabelText(digit));
      }
      clock += 1000;
      await fireEvent.press(screen.getByLabelText('決定'));
    }
    expect(await screen.findByText('20 / 20 問 正解')).toBeTruthy();
    expect(screen.getByText('20 秒')).toBeTruthy();
    expect(screen.getByText('段階が 2 に上がりました！')).toBeTruthy();
  });

  it('自己ベストを更新しなかった回も、結果画面に自己ベストを出す', async () => {
    let clock = NOW;
    await render(<AppRoot storage={memoryStorage()} random={seededRandom(7)} now={() => clock} />);
    // 画面と同じ順に乱数を使い、2 回分の問題を再現する。
    const random = seededRandom(7);
    const rounds = [makeProblems(1, random), makeProblems(1, random)];
    for (const [i, problems] of rounds.entries()) {
      await fireEvent.press(await screen.findByLabelText('暗算 20 問'));
      await fireEvent.press(screen.getByText('スタート'));
      for (const problem of problems) {
        for (const digit of String(problem.answer)) {
          await fireEvent.press(screen.getByLabelText(digit));
        }
        clock += i === 0 ? 3000 : 4000;
        await fireEvent.press(screen.getByLabelText('決定'));
      }
      if (i === 0) {
        expect(await screen.findByText('🎉 自己ベスト更新！')).toBeTruthy();
        await fireEvent.press(screen.getByText('メニューへ'));
      }
    }
    expect(await screen.findByText('80 秒')).toBeTruthy();
    expect(screen.queryByText('🎉 自己ベスト更新！')).toBeNull();
    expect(screen.getByText('段階 1 の自己ベスト 20 / 20 問・60 秒')).toBeTruthy();
  });

  it('雲の連想は、時間切れのときに入力欄に残っていた答えも数える', async () => {
    jest.useFakeTimers();
    try {
      let clock = NOW;
      await render(<AppRoot storage={memoryStorage()} random={seededRandom(3)} now={() => clock} />);
      await fireEvent.press(await screen.findByLabelText('雲の連想'));
      await fireEvent.press(screen.getByText(`${CLOUD_SECONDS} 秒スタート`));
      await fireEvent.changeText(screen.getByLabelText('答え'), 'ひつじ');
      await fireEvent.press(screen.getByText('追加'));
      await fireEvent.changeText(screen.getByLabelText('答え'), 'くじら');
      clock += CLOUD_SECONDS * 1000;
      await act(() => jest.advanceTimersByTime(250));
      expect(await screen.findByText('4 点')).toBeTruthy();
      expect(screen.getByText('答え 2 個（うち初めての答え 2 個）')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('雲の連想は、入力の直後に決定しても、描画を待たずにその答えを数える', async () => {
    jest.useFakeTimers();
    try {
      let clock = NOW;
      await render(<AppRoot storage={memoryStorage()} random={seededRandom(3)} now={() => clock} />);
      await fireEvent.press(await screen.findByLabelText('雲の連想'));
      await fireEvent.press(screen.getByText(`${CLOUD_SECONDS} 秒スタート`));
      const input = screen.getByLabelText('答え');
      // 入力と決定を 1 つの act に入れ、その間に描画が入らないようにする。
      await act(async () => {
        input.props.onChangeText('ひつじ');
        input.props.onSubmitEditing();
        input.props.onChangeText('くじら');
        input.props.onSubmitEditing();
      });
      clock += CLOUD_SECONDS * 1000;
      await act(() => jest.advanceTimersByTime(250));
      expect(await screen.findByText('答え 2 個（うち初めての答え 2 個）')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('保存に失敗したら、メニューに戻っても知らせ、次の保存が成功すると消す', async () => {
    const data: Record<string, string> = {};
    let failing = true;
    const storage: KeyValueStorage = {
      getItem: async (key) => data[key] ?? null,
      setItem: async (key, value) => {
        if (failing) throw new Error('disk full');
        data[key] = value;
      },
    };
    await render(<AppRoot storage={storage} random={seededRandom(42)} now={() => NOW} />);
    // 画面と同じ順に乱数を使い、1 回目（段階 1）と 2 回目（段階 2）の並びを再現する。
    const random = seededRandom(42);
    const decks = [makeDeck(1, random), makeDeck(2, random)];
    const playMemory = async (deck: ReturnType<typeof makeDeck>) => {
      await fireEvent.press(await screen.findByLabelText('神経衰弱'));
      const cards = screen.getAllByLabelText('伏せたカード');
      const done = new Set<number>();
      for (let i = 0; i < deck.length; i++) {
        if (done.has(i)) continue;
        const j = deck.findIndex((c, k) => k !== i && c.symbol === deck[i].symbol);
        await fireEvent.press(cards[i]);
        await fireEvent.press(cards[j]);
        done.add(i).add(j);
      }
    };
    await playMemory(decks[0]);
    expect(await screen.findByText(/記録を保存できませんでした/)).toBeTruthy();
    await fireEvent.press(screen.getByText('メニューへ'));
    expect(screen.getByText(/記録を保存できませんでした/)).toBeTruthy();
    expect(data['records.v1']).toBeUndefined();

    failing = false;
    await playMemory(decks[1]);
    expect(await screen.findByText('結果')).toBeTruthy();
    await act(async () => {});
    expect(screen.queryByText(/記録を保存できませんでした/)).toBeNull();
    expect(JSON.parse(data['records.v1']).plays.memory).toBe(2);
  });
});
