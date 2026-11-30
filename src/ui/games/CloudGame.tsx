import { RefObject, useEffect, useMemo, useRef, useState } from 'react';
import {
  HostInstance,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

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

/**
 * キーボードが、渡した View の下の端から覆う高さを返す。
 * 画面を端まで使う設定（edge-to-edge）では Android が画面を縮めないので、
 * View の位置とキーボードの上の端を比べて、空ける高さを自分で求める。
 * View の外の大きさは中の余白で変わらないので、測った値は余白を足した後も同じになる。
 */
function useKeyboardOverlap(view: RefObject<HostInstance | null>): number {
  const [overlap, setOverlap] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      view.current?.measureInWindow((_x, y, _width, height) => {
        const covered = y + height - e.endCoordinates.screenY;
        // 覆われるときは、入力欄がキーボードに接しないよう 8 だけ多く空ける。
        setOverlap(covered > 0 ? covered + 8 : 0);
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setOverlap(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [view]);
  return overlap;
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
  // 雲は、キーボードを除いて空いた高さに収まる大きさにする。
  const [cloudAreaHeight, setCloudAreaHeight] = useState<number | null>(null);
  const cloudSize = Math.min(width - 32, 360, cloudAreaHeight === null ? 360 : cloudAreaHeight / 0.7);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(CLOUD_SECONDS);
  const [text, setText] = useState('');
  const [answers, setAnswers] = useState<string[]>([]);
  const finished = useRef(false);
  const answersRef = useRef<string[]>([]);
  const textRef = useRef('');
  const area = useRef<HostInstance>(null);
  const keyboardSpace = useKeyboardOverlap(area);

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

  // 描画を待たずに最新の入力を読むため、state ではなく ref から読む。
  const add = () => {
    const answer = textRef.current.trim();
    changeText('');
    if (answer.length === 0) {
      return;
    }
    const key = normalizeAnswer(answer);
    if (answersRef.current.some((a) => normalizeAnswer(a) === key)) {
      return;
    }
    const next = [...answersRef.current, answer];
    answersRef.current = next;
    setAnswers(next);
  };

  return (
    <Screen title="雲の連想" onBack={onQuit}>
      {/* キーボードが出たら、その分だけ下を空け、入力欄と答えの一覧をキーボードの上に出す。 */}
      <View ref={area} style={[styles.fill, { paddingBottom: keyboardSpace }]}>
        <Text style={styles.prompt}>この雲は何に見える？ 正解はありません。思いつくだけ挙げよう。</Text>
        <View style={styles.cloudArea} onLayout={(e) => setCloudAreaHeight(e.nativeEvent.layout.height)}>
          <CloudShape puffs={puffs} size={cloudSize} />
        </View>
        {startedAt === null ? (
          <Button label={`${CLOUD_SECONDS} 秒スタート`} onPress={() => setStartedAt(now())} />
        ) : (
          <View style={styles.play}>
            <Text style={styles.timer} accessibilityLabel={`残り ${remaining} 秒`}>
              残り {remaining} 秒 ・ {answers.length} 個
            </Text>
            {/* 入力欄の上に 1 行で並べ、新しい答えを左に出す。 */}
            <ScrollView
              horizontal
              keyboardShouldPersistTaps="handled"
              style={styles.answersRow}
              contentContainerStyle={styles.answers}
            >
              {[...answers].reverse().map((a) => (
                <Text key={a} style={styles.answer}>
                  {a}
                </Text>
              ))}
            </ScrollView>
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
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  cloudArea: { flex: 1, alignItems: 'center', justifyContent: 'center', marginVertical: 12 },
  prompt: { fontSize: 16, color: colors.text },
  sky: { backgroundColor: colors.sky, borderRadius: 16, overflow: 'hidden' },
  puff: { position: 'absolute', backgroundColor: '#FFFFFF' },
  play: { gap: 8 },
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
  answersRow: { flexGrow: 0, minHeight: 40 },
  answers: { gap: 8, alignItems: 'center' },
  answer: {
    backgroundColor: colors.card,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 16,
    color: colors.text,
  },
});
