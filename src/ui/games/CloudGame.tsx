import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { CLOUD_SECONDS, makeCloud, normalizeAnswer, Puff } from '../../domain/cloud';
import { Random } from '../../domain/random';
import { Button, colors, Screen } from '../common';

export function CloudShape({ puffs, size }: { puffs: Puff[]; size: number }) {
  return (
    <View style={[styles.sky, { width: size, height: size * 0.7 }]} accessibilityLabel="雲の形">
      {puffs.map((p, i) => (
        <View
          key={i}
          style={[
            styles.puff,
            {
              left: (p.x - p.r) * size,
              top: (p.y - p.r) * size * 0.7,
              width: p.r * 2 * size,
              height: p.r * 2 * size,
              borderRadius: p.r * size,
            },
          ]}
        />
      ))}
    </View>
  );
}

export function CloudGame({
  random,
  now,
  onFinish,
  onQuit,
}: {
  random: Random;
  now: () => number;
  onFinish: (answers: string[]) => void;
  onQuit: () => void;
}) {
  const puffs = useMemo(() => makeCloud(random), [random]);
  const { width } = useWindowDimensions();
  const cloudSize = Math.min(width - 32, 360);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(CLOUD_SECONDS);
  const [text, setText] = useState('');
  const [answers, setAnswers] = useState<string[]>([]);
  const finished = useRef(false);
  const answersRef = useRef<string[]>([]);
  const textRef = useRef('');

  useEffect(() => {
    if (startedAt === null) {
      return;
    }
    const timer = setInterval(() => {
      const left = Math.max(0, CLOUD_SECONDS - Math.floor((now() - startedAt) / 1000));
      setRemaining(left);
      if (left === 0 && !finished.current) {
        finished.current = true;
        clearInterval(timer);
        // 時間切れのときに入力欄に残っている答えも数える。
        const pending = textRef.current.trim();
        onFinish(pending.length > 0 ? [...answersRef.current, pending] : answersRef.current);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [startedAt, now, onFinish]);

  const changeText = (value: string) => {
    textRef.current = value;
    setText(value);
  };

  const add = () => {
    const answer = text.trim();
    changeText('');
    if (answer.length === 0) {
      return;
    }
    const key = normalizeAnswer(answer);
    if (answers.some((a) => normalizeAnswer(a) === key)) {
      return;
    }
    const next = [...answers, answer];
    answersRef.current = next;
    setAnswers(next);
  };

  return (
    <Screen title="雲の連想" onBack={onQuit}>
      <View style={styles.top}>
        <Text style={styles.prompt}>この雲は何に見える？ 正解はありません。思いつくだけ挙げよう。</Text>
        <CloudShape puffs={puffs} size={cloudSize} />
      </View>
      {startedAt === null ? (
        <Button label={`${CLOUD_SECONDS} 秒スタート`} onPress={() => setStartedAt(now())} />
      ) : (
        <View style={styles.play}>
          <Text style={styles.timer} accessibilityLabel={`残り ${remaining} 秒`}>
            残り {remaining} 秒 ・ {answers.length} 個
          </Text>
          <View style={styles.inputRow}>
            <TextInput
              value={text}
              onChangeText={changeText}
              onSubmitEditing={add}
              submitBehavior="submit"
              placeholder="例：ひつじ"
              accessibilityLabel="答え"
              returnKeyType="done"
              autoFocus
              style={styles.input}
            />
            <Button label="追加" onPress={add} />
          </View>
          <ScrollView contentContainerStyle={styles.answers}>
            {answers.map((a) => (
              <Text key={a} style={styles.answer}>
                {a}
              </Text>
            ))}
          </ScrollView>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', gap: 12, marginBottom: 16 },
  prompt: { fontSize: 16, color: colors.text },
  sky: { backgroundColor: colors.sky, borderRadius: 16, overflow: 'hidden' },
  puff: { position: 'absolute', backgroundColor: '#FFFFFF' },
  play: { flex: 1, gap: 8 },
  timer: { fontSize: 18, fontWeight: 'bold', color: colors.text },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 18,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 8 },
  answer: {
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 16,
    color: colors.text,
  },
});
