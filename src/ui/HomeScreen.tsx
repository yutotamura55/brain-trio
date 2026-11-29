import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GameId, Records } from '../domain/records';
import { currentStreak } from '../domain/streak';
import { CLOUD_SECONDS } from '../domain/cloud';
import { PROBLEM_COUNT } from '../domain/arithmetic';
import { colors, SaveFailedNotice, Screen } from './common';

type GameInfo = { id: GameId; name: string; area: string; summary: string };

export const GAMES: GameInfo[] = [
  {
    id: 'cloud',
    name: '雲の連想',
    area: '発想力',
    summary: `雲の形が何に見えるかを、${CLOUD_SECONDS} 秒でいくつも挙げる`,
  },
  { id: 'arithmetic', name: `暗算 ${PROBLEM_COUNT} 問`, area: '計算', summary: '足し算・引き算・掛け算を速く解く' },
  { id: 'memory', name: '神経衰弱', area: '暗記', summary: '同じ絵のカードを、少ない手数でそろえる' },
  { id: 'nback', name: 'n-back', area: '暗記', summary: '出てくる記号が n 個前と同じかを答える' },
];

function levelLabel(game: GameId, records: Records): string {
  switch (game) {
    case 'cloud':
      return records.best.cloud === null ? 'まだ遊んでいません' : `自己ベスト ${records.best.cloud.points} 点`;
    case 'arithmetic':
      return `段階 ${records.levels.arithmetic}`;
    case 'memory':
      return `段階 ${records.levels.memory}`;
    case 'nback':
      return `n = ${records.levels.nback}`;
  }
}

export function HomeScreen({
  records,
  today,
  saveFailed,
  onSelect,
}: {
  records: Records;
  today: string;
  saveFailed: boolean;
  onSelect: (game: GameId) => void;
}) {
  const streak = currentStreak(records.streak, today);
  const playedToday = records.streak.lastPlayedOn === today;
  return (
    <Screen title="brain-trio">
      {saveFailed && <SaveFailedNotice />}
      <ScrollView contentContainerStyle={styles.list}>
        <View style={styles.streak} accessibilityLabel={`連続 ${streak} 日`}>
          <Text style={styles.streakNumber}>🔥 {streak} 日</Text>
          <Text style={styles.streakNote}>
            {playedToday ? '今日も遊びました。' : '今日 1 回遊ぶと日数が続きます。'}1 日休んでも途切れません。
          </Text>
        </View>
        {GAMES.map((game) => (
          <Pressable
            key={game.id}
            accessibilityRole="button"
            accessibilityLabel={game.name}
            onPress={() => onSelect(game.id)}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <Text style={styles.area}>{game.area}</Text>
            <Text style={styles.name}>{game.name}</Text>
            <Text style={styles.summary}>{game.summary}</Text>
            <Text style={styles.level}>{levelLabel(game.id, records)}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12, paddingBottom: 24 },
  streak: { backgroundColor: '#FFF7ED', borderRadius: 16, padding: 16 },
  streakNumber: { fontSize: 28, fontWeight: 'bold', color: '#C2410C' },
  streakNote: { fontSize: 14, color: colors.subtle, marginTop: 4 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 16, gap: 4 },
  pressed: { opacity: 0.7 },
  area: { fontSize: 13, color: colors.primary, fontWeight: 'bold' },
  name: { fontSize: 20, fontWeight: 'bold', color: colors.text },
  summary: { fontSize: 14, color: colors.subtle },
  level: { fontSize: 14, color: colors.text, marginTop: 4 },
});
