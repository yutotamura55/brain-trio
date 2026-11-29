import { StyleSheet, Text, View } from 'react-native';

import { GameResult, Outcome } from '../domain/records';
import { Button, colors, Screen } from './common';

function scoreLines(result: GameResult, outcome: Outcome): string[] {
  switch (result.game) {
    case 'cloud': {
      const s = outcome.cloudScore;
      return s === undefined ? [] : [`${s.points} 点`, `答え ${s.answers} 個（うち初めての答え ${s.fresh} 個）`];
    }
    case 'arithmetic':
      return [`${result.correct} / 20 問 正解`, `${result.seconds} 秒`];
    case 'memory':
      return [`${result.moves} 手でそろえました`];
    case 'nback':
      return [`正答率 ${Math.round(result.accuracy * 100)}%`];
  }
}

function levelLine(result: GameResult, outcome: Outcome): string | null {
  if (result.game === 'cloud') {
    return null;
  }
  const unit = result.game === 'nback' ? 'n' : '段階';
  if (outcome.levelAfter > outcome.levelBefore) {
    return `${unit}が ${outcome.levelAfter} に上がりました！`;
  }
  if (outcome.levelAfter < outcome.levelBefore) {
    return `${unit}を ${outcome.levelAfter} に戻しました。`;
  }
  return `次も${unit} ${outcome.levelAfter} です。`;
}

export function ResultScreen({
  result,
  outcome,
  saveFailed,
  onAgain,
  onHome,
}: {
  result: GameResult;
  outcome: Outcome;
  saveFailed: boolean;
  onAgain: () => void;
  onHome: () => void;
}) {
  const level = levelLine(result, outcome);
  return (
    <Screen title="結果" onBack={onHome}>
      <View style={styles.box}>
        {saveFailed && (
          <Text style={styles.error}>記録を保存できませんでした。アプリを開き直すと、今回の記録は残っていません。</Text>
        )}
        {scoreLines(result, outcome).map((line, i) => (
          <Text key={line} style={i === 0 ? styles.main : styles.sub}>
            {line}
          </Text>
        ))}
        {outcome.newBest && <Text style={styles.best}>🎉 自己ベスト更新！</Text>}
        {level !== null && <Text style={styles.sub}>{level}</Text>}
        <Text style={styles.sub}>🔥 連続 {outcome.streak} 日</Text>
      </View>
      <View style={styles.actions}>
        <Button label="もう一度" onPress={onAgain} />
        <Button label="メニューへ" kind="secondary" onPress={onHome} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.card, borderRadius: 16, padding: 20, gap: 8, alignItems: 'center' },
  error: { fontSize: 14, color: colors.bad },
  main: { fontSize: 36, fontWeight: 'bold', color: colors.text },
  sub: { fontSize: 18, color: colors.text },
  best: { fontSize: 22, fontWeight: 'bold', color: colors.good },
  actions: { gap: 12, marginTop: 24 },
});
