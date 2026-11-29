import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { makeProblems, PROBLEM_COUNT, promoteSecondsFor } from '../../domain/arithmetic';
import { Random } from '../../domain/random';
import { Button, colors, Screen } from '../common';

const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '消す', '0', '決定'];

export function ArithmeticGame({
  level,
  random,
  now,
  onFinish,
  onQuit,
}: {
  level: number;
  random: Random;
  now: () => number;
  onFinish: (result: { correct: number; seconds: number }) => void;
  onQuit: () => void;
}) {
  const problems = useMemo(() => makeProblems(level, random), [level, random]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState('');
  const [correct, setCorrect] = useState(0);
  const [lastWasRight, setLastWasRight] = useState<boolean | null>(null);
  const finished = useRef(false);

  const press = (key: string) => {
    if (startedAt === null || finished.current) {
      return;
    }
    if (key === '消す') {
      setInput(input.slice(0, -1));
      return;
    }
    if (key !== '決定') {
      if (input.length < 5) {
        setInput(input + key);
      }
      return;
    }
    if (input.length === 0) {
      return;
    }
    const right = Number(input) === problems[index].answer;
    const nextCorrect = correct + (right ? 1 : 0);
    setCorrect(nextCorrect);
    setLastWasRight(right);
    setInput('');
    if (index + 1 === PROBLEM_COUNT) {
      finished.current = true;
      onFinish({ correct: nextCorrect, seconds: Math.round((now() - startedAt) / 100) / 10 });
      return;
    }
    setIndex(index + 1);
  };

  const problem = problems[index];
  return (
    <Screen title={`暗算 20 問（段階 ${level}）`} onBack={onQuit}>
      {startedAt === null ? (
        <View style={styles.intro}>
          <Text style={styles.text}>20 問を解く時間を計ります。</Text>
          <Text style={styles.text}>全問正解で {promoteSecondsFor(level)} 秒以内なら、次の段階に上がります。</Text>
          <Button label="スタート" onPress={() => setStartedAt(now())} />
        </View>
      ) : (
        <View style={styles.play}>
          <Text style={styles.progress}>
            {index + 1} / {PROBLEM_COUNT}
            {lastWasRight === null ? '' : lastWasRight ? '  ○ 正解' : '  × 不正解'}
          </Text>
          <Text style={styles.problem} accessibilityLabel="問題">
            {problem.left} {problem.operator} {problem.right} =
          </Text>
          <Text style={styles.answer} accessibilityLabel="入力した答え">
            {input === '' ? '　' : input}
          </Text>
          <View style={styles.pad}>
            {KEYS.map((key) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={key}
                onPress={() => press(key)}
                style={({ pressed }) => [styles.key, key === '決定' && styles.enter, pressed && styles.pressed]}
              >
                <Text style={[styles.keyText, key === '決定' && styles.enterText]}>{key}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 16 },
  text: { fontSize: 16, color: colors.text },
  play: { flex: 1, alignItems: 'center', gap: 8 },
  progress: { fontSize: 16, color: colors.subtle },
  problem: { fontSize: 40, fontWeight: 'bold', color: colors.text },
  answer: { fontSize: 40, color: colors.primary, minWidth: 120, textAlign: 'center' },
  pad: { flexDirection: 'row', flexWrap: 'wrap', width: '100%', maxWidth: 300, gap: 8, justifyContent: 'center' },
  key: {
    width: '30%',
    height: 64,
    borderRadius: 12,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enter: { backgroundColor: colors.primary },
  pressed: { opacity: 0.6 },
  keyText: { fontSize: 24, color: colors.text },
  enterText: { color: '#FFFFFF', fontWeight: 'bold' },
});
