import { useEffect, useMemo, useReducer, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { makeProblems, PROBLEM_COUNT, Problem, promoteSecondsFor } from '../../domain/arithmetic';
import { Random } from '../../domain/random';
import { Button, colors, Screen } from '../common';

const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '消す', '0', '決定'];
const MAX_DIGITS = 5;

type State = {
  startedAt: number | null;
  index: number;
  input: string;
  correct: number;
  lastWasRight: boolean | null;
  /** 全問を答え終えた時刻。 */
  finishedAt: number | null;
};

type Action = { type: 'start'; at: number } | { type: 'key'; key: string; at: number };

const initial: State = { startedAt: null, index: 0, input: '', correct: 0, lastWasRight: null, finishedAt: null };

/** キーを押すたびに、その時点の状態から次の状態を作る。続けて押しても古い値を使わない。 */
function makeReducer(problems: Problem[]) {
  return (state: State, action: Action): State => {
    if (action.type === 'start') {
      return state.startedAt === null ? { ...state, startedAt: action.at } : state;
    }
    if (state.startedAt === null || state.finishedAt !== null) {
      return state;
    }
    const { key } = action;
    if (key === '消す') {
      return { ...state, input: state.input.slice(0, -1) };
    }
    if (key !== '決定') {
      return state.input.length < MAX_DIGITS ? { ...state, input: state.input + key } : state;
    }
    if (state.input.length === 0) {
      return state;
    }
    const right = Number(state.input) === problems[state.index].answer;
    const last = state.index + 1 === PROBLEM_COUNT;
    return {
      ...state,
      input: '',
      correct: state.correct + (right ? 1 : 0),
      lastWasRight: right,
      index: last ? state.index : state.index + 1,
      finishedAt: last ? action.at : null,
    };
  };
}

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
  const reducer = useMemo(() => makeReducer(problems), [problems]);
  const [state, dispatch] = useReducer(reducer, initial);
  const reported = useRef(false);

  useEffect(() => {
    if (state.finishedAt === null || state.startedAt === null || reported.current) {
      return;
    }
    reported.current = true;
    onFinish({ correct: state.correct, seconds: Math.round((state.finishedAt - state.startedAt) / 100) / 10 });
  }, [state, onFinish]);

  const problem = problems[state.index];
  return (
    <Screen title={`暗算 ${PROBLEM_COUNT} 問（段階 ${level}）`} onBack={onQuit}>
      {state.startedAt === null ? (
        <View style={styles.intro}>
          <Text style={styles.text}>{PROBLEM_COUNT} 問を解く時間を計ります。</Text>
          <Text style={styles.text}>全問正解で {promoteSecondsFor(level)} 秒以内なら、次の段階に上がります。</Text>
          <Button label="スタート" onPress={() => dispatch({ type: 'start', at: now() })} />
        </View>
      ) : (
        <View style={styles.play}>
          <Text style={styles.progress}>
            {state.index + 1} / {PROBLEM_COUNT}
            {state.lastWasRight === null ? '' : state.lastWasRight ? '  ○ 正解' : '  × 不正解'}
          </Text>
          <Text style={styles.problem} accessibilityLabel="問題">
            {problem.left} {problem.operator} {problem.right} =
          </Text>
          <Text style={styles.answer} accessibilityLabel="入力した答え">
            {state.input === '' ? '　' : state.input}
          </Text>
          <View style={styles.pad}>
            {KEYS.map((key) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={key}
                onPress={() => dispatch({ type: 'key', key, at: now() })}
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
