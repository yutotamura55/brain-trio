import { StyleSheet, Text, View } from 'react-native';

import { PROBLEM_COUNT } from '../domain/arithmetic';
import { GameResult, Outcome, Records } from '../domain/records';
import { Button, colors, SaveFailedNotice, Screen } from './common';

function scoreLines(result: GameResult, outcome: Outcome): string[] {
  switch (result.game) {
    case 'cloud': {
      const s = outcome.cloudScore;
      return s === undefined ? [] : [`${s.points} 点`, `答え ${s.answers} 個（うち初めての答え ${s.fresh} 個）`];
    }
    case 'arithmetic':
      return [`${result.correct} / ${PROBLEM_COUNT} 問 正解`, `${result.seconds} 秒`];
    case 'memory':
      return [`${result.moves} 手でそろえました`];
    case 'nback':
      return [
        `得点 ${Math.round(result.result.score * 100)}%`,
        `「同じ」を見つけた ${result.result.hits} / ${result.result.matches} 回`,
        `違うのに押した ${result.result.falseAlarms} / ${result.result.nonMatches} 回`,
      ];
  }
}

/** 遊んだゲーム（段階ごとのものは遊んだ段階）の自己ベスト。今回の結果を足した後の記録から読む。 */
function bestLine(result: GameResult, records: Records): string | null {
  switch (result.game) {
    case 'cloud': {
      const best = records.best.cloud;
      return best === null ? null : `自己ベスト ${best.points} 点`;
    }
    case 'arithmetic': {
      const best = records.best.arithmetic[String(result.level)];
      return best === undefined
        ? null
        : `段階 ${result.level} の自己ベスト ${best.correct} / ${PROBLEM_COUNT} 問・${best.seconds} 秒`;
    }
    case 'memory': {
      const best = records.best.memory[String(result.level)];
      return best === undefined ? null : `段階 ${result.level} の自己ベスト ${best.moves} 手`;
    }
    case 'nback': {
      const best = records.best.nback[String(result.n)];
      return best === undefined ? null : `n = ${result.n} の自己ベスト 得点 ${Math.round(best.score * 100)}%`;
    }
  }
}

function levelLine(result: GameResult, outcome: Outcome): string | null {
  if (result.game === 'cloud') {
    return null;
  }
  // n は英字なので、後ろの助詞との間を空ける。
  const unit = result.game === 'nback' ? 'n ' : '段階';
  const current = result.game === 'nback' ? ` n = ${outcome.levelAfter}` : `段階 ${outcome.levelAfter}`;
  if (outcome.levelAfter > outcome.levelBefore) {
    return `${unit}が ${outcome.levelAfter} に上がりました！`;
  }
  if (outcome.levelAfter < outcome.levelBefore) {
    return `${unit}を ${outcome.levelAfter} に戻しました。`;
  }
  return `次も${current} です。`;
}

export function ResultScreen({
  result,
  outcome,
  records,
  saveFailed,
  onAgain,
  onHome,
}: {
  result: GameResult;
  outcome: Outcome;
  records: Records;
  saveFailed: boolean;
  onAgain: () => void;
  onHome: () => void;
}) {
  const level = levelLine(result, outcome);
  const best = bestLine(result, records);
  return (
    <Screen title="結果" onBack={onHome}>
      {saveFailed && <SaveFailedNotice />}
      <View style={styles.box}>
        {scoreLines(result, outcome).map((line, i) => (
          <Text
            key={line}
            style={i === 0 ? styles.main : styles.sub}
            // 端末の幅が狭くても主な結果を 1 行に収める。
            numberOfLines={i === 0 ? 1 : undefined}
            adjustsFontSizeToFit={i === 0}
          >
            {line}
          </Text>
        ))}
        {outcome.newBest ? (
          <Text style={styles.best}>🎉 自己ベスト更新！</Text>
        ) : (
          best !== null && <Text style={styles.sub}>{best}</Text>
        )}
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
  main: { fontSize: 36, fontWeight: 'bold', color: colors.text, textAlign: 'center' },
  sub: { fontSize: 18, color: colors.text },
  best: { fontSize: 22, fontWeight: 'bold', color: colors.good },
  actions: { gap: 12, marginTop: 24 },
});
