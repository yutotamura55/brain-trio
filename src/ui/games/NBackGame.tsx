import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { makeSequence, MATCH_COUNT, NBackScore, scoreNBack } from '../../domain/nback';
import { Random } from '../../domain/random';
import { Button, colors, Screen } from '../common';

/** 1 つの記号の番の長さ。 */
export const STEP_MS = 2500;
/** 番の終わりに記号を消しておく時間。同じ記号が続いても、次の番に移ったと分かるようにする。 */
export const GAP_MS = 400;

export function NBackGame({
  n,
  random,
  onFinish,
  onQuit,
}: {
  n: number;
  random: Random;
  onFinish: (result: NBackScore) => void;
  onQuit: () => void;
}) {
  const sequence = useMemo(() => makeSequence(n, random), [n, random]);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const answered = useRef<boolean[]>([]);
  const [pressedNow, setPressedNow] = useState(false);
  /** 記号を消した番。index と同じなら、今の番の記号を消している。 */
  const [hiddenIndex, setHiddenIndex] = useState(-1);
  const finished = useRef(false);

  useEffect(() => {
    if (!started) {
      return;
    }
    const timer = setTimeout(() => setHiddenIndex(index), STEP_MS - GAP_MS);
    return () => clearTimeout(timer);
  }, [started, index]);

  useEffect(() => {
    if (!started) {
      return;
    }
    const timer = setTimeout(() => {
      if (index + 1 < sequence.length) {
        setIndex(index + 1);
        setPressedNow(false);
        return;
      }
      if (!finished.current) {
        finished.current = true;
        onFinish(scoreNBack(sequence, n, answered.current));
      }
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [started, index, sequence, n, onFinish]);

  const same = () => {
    if (index < n || pressedNow) {
      return;
    }
    answered.current[index] = true;
    setPressedNow(true);
  };

  return (
    <Screen title={`n-back（n = ${n}）`} onBack={onQuit}>
      {!started ? (
        <View style={styles.intro}>
          <Text style={styles.text}>記号が 1 つずつ出ます。</Text>
          <Text style={styles.text}>今の記号が {n} 個前と同じなら「同じ」を押します。違うときは何も押しません。</Text>
          <Text style={styles.text}>
            {sequence.length - n} 回のうち {MATCH_COUNT} 回が「同じ」です。
          </Text>
          <Text style={styles.text}>同じときに押せた割合と、違うときに押さなかった割合の平均が得点です。</Text>
          <Text style={styles.text}>得点が 8 割以上なら n が 1 つ上がり、5 割未満なら 1 つ下がります。</Text>
          <Button label="スタート" onPress={() => setStarted(true)} />
        </View>
      ) : (
        <View style={styles.play}>
          <Text style={styles.progress}>
            {index + 1} / {sequence.length}
            {index < n ? `（最初の ${n} 個は覚えるだけ）` : ''}
          </Text>
          <Text style={styles.symbol} accessibilityLabel="記号">
            {hiddenIndex === index ? ' ' : sequence[index]}
          </Text>
          <Button label={pressedNow ? '押しました' : '同じ'} onPress={same} disabled={index < n || pressedNow} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 16 },
  text: { fontSize: 16, color: colors.text },
  play: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  progress: { fontSize: 16, color: colors.subtle },
  symbol: { fontSize: 120, color: colors.primary },
});
