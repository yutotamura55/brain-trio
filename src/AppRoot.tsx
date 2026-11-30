import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text } from 'react-native';

import { localDateKey } from './domain/dates';
import { Random } from './domain/random';
import { NBackScore } from './domain/nback';
import { applyResult, GameId, GameResult, Outcome, Records } from './domain/records';
import { KeyValueStorage, loadRecords, saveRecords } from './storage/recordsStore';
import { colors, Screen } from './ui/common';
import { ArithmeticGame } from './ui/games/ArithmeticGame';
import { CloudGame } from './ui/games/CloudGame';
import { MemoryGame } from './ui/games/MemoryGame';
import { NBackGame } from './ui/games/NBackGame';
import { HomeScreen } from './ui/HomeScreen';
import { ResultScreen } from './ui/ResultScreen';

type Route =
  | { name: 'home' }
  | { name: 'play'; game: GameId; round: number }
  | { name: 'result'; result: GameResult; outcome: Outcome };

export type AppDeps = {
  storage: KeyValueStorage;
  random: Random;
  /** ミリ秒の現在時刻。 */
  now: () => number;
};

export function AppRoot({ storage, random, now }: AppDeps) {
  const [records, setRecords] = useState<Records | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [view, setView] = useState<Route>({ name: 'home' });
  // 最後の保存が失敗したか。次の保存は、それまでの記録をすべて含むので、成功すれば消す。
  const [saveFailed, setSaveFailed] = useState(false);
  const recordsRef = useRef<Records | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const round = useRef(0);

  useEffect(() => {
    let active = true;
    loadRecords(storage)
      .then((loaded) => {
        if (!active) {
          return;
        }
        if (loaded.ok) {
          recordsRef.current = loaded.records;
          setRecords(loaded.records);
        } else {
          setLoadFailed(true);
        }
      })
      .catch(() => {
        if (active) {
          setLoadFailed(true);
        }
      });
    return () => {
      active = false;
    };
  }, [storage]);

  // 今日の日付は描画のたびに計算する。日をまたいで前面に戻ったときに、連続日数の表示を計算し直す。
  const [, setActivatedAt] = useState(0);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setActivatedAt(now());
      }
    });
    return () => subscription.remove();
  }, [now]);

  const goHome = useCallback(() => setView({ name: 'home' }), []);
  const play = useCallback((game: GameId) => {
    round.current += 1;
    setView({ name: 'play', game, round: round.current });
  }, []);

  const finish = useCallback(
    (result: GameResult) => {
      const current = recordsRef.current;
      if (current === null) {
        return;
      }
      const { records: next, outcome } = applyResult(current, result, localDateKey(new Date(now())));
      recordsRef.current = next;
      setRecords(next);
      setView({ name: 'result', result, outcome });
      // 保存は呼ばれた順に 1 つずつ行う。後の記録が前の記録で上書きされないようにする。
      saveQueue.current = saveQueue.current
        .then(() => saveRecords(storage, next))
        .then(
          () => setSaveFailed(false),
          () => setSaveFailed(true),
        );
    },
    [now, storage],
  );

  const finishCloud = useCallback((answers: string[]) => finish({ game: 'cloud', answers }), [finish]);
  const finishMemory = useCallback(
    (moves: number) => finish({ game: 'memory', level: recordsRef.current?.levels.memory ?? 1, moves }),
    [finish],
  );
  const finishNBack = useCallback(
    (result: NBackScore) => finish({ game: 'nback', n: recordsRef.current?.levels.nback ?? 1, result }),
    [finish],
  );
  const finishArithmetic = useCallback(
    (r: { correct: number; seconds: number }) =>
      finish({ game: 'arithmetic', level: recordsRef.current?.levels.arithmetic ?? 1, ...r }),
    [finish],
  );

  if (loadFailed) {
    return (
      <Screen title="brain-trio">
        <Text style={styles.message}>記録を読み込めませんでした。記録を消さないよう、遊ぶ画面は開きません。</Text>
      </Screen>
    );
  }
  if (records === null) {
    return (
      <Screen title="brain-trio">
        <Text style={styles.message}>読み込んでいます…</Text>
      </Screen>
    );
  }

  const today = localDateKey(new Date(now()));
  switch (view.name) {
    case 'home':
      return <HomeScreen records={records} today={today} saveFailed={saveFailed} onSelect={play} />;
    case 'result':
      return (
        <ResultScreen
          result={view.result}
          outcome={view.outcome}
          records={records}
          saveFailed={saveFailed}
          onAgain={() => play(view.result.game)}
          onHome={goHome}
        />
      );
    case 'play':
      switch (view.game) {
        case 'cloud':
          return <CloudGame key={view.round} random={random} now={now} onFinish={finishCloud} onQuit={goHome} />;
        case 'arithmetic':
          return (
            <ArithmeticGame
              key={view.round}
              level={records.levels.arithmetic}
              random={random}
              now={now}
              onFinish={finishArithmetic}
              onQuit={goHome}
            />
          );
        case 'memory':
          return (
            <MemoryGame
              key={view.round}
              level={records.levels.memory}
              random={random}
              onFinish={finishMemory}
              onQuit={goHome}
            />
          );
        case 'nback':
          return (
            <NBackGame
              key={view.round}
              n={records.levels.nback}
              random={random}
              onFinish={finishNBack}
              onQuit={goHome}
            />
          );
      }
  }
}

const styles = StyleSheet.create({
  message: { fontSize: 16, color: colors.text },
});
