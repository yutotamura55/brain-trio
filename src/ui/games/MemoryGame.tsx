import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { closeMismatch, flip, isCleared, makeDeck, pairsFor, promoteMovesFor, startMemory } from '../../domain/memory';
import { Random } from '../../domain/random';
import { colors, Screen, SCREEN_PADDING } from '../common';

/** カードの間の幅。 */
const GAP = 8;

/** カードの幅を高さで割った値。 */
const CARD_ASPECT = 0.8;

/** 組にならなかった 2 枚を見せておく時間。 */
export const MISMATCH_MS = 800;

export function MemoryGame({
  level,
  random,
  onFinish,
  onQuit,
}: {
  level: number;
  random: Random;
  onFinish: (moves: number) => void;
  onQuit: () => void;
}) {
  const deck = useMemo(() => makeDeck(level, random), [level, random]);
  const [state, setState] = useState(() => startMemory(deck));
  const finished = useRef(false);

  useEffect(() => {
    if (state.faceUp.length !== 2) {
      return;
    }
    const timer = setTimeout(() => setState(closeMismatch), MISMATCH_MS);
    return () => clearTimeout(timer);
  }, [state.faceUp]);

  useEffect(() => {
    if (isCleared(state) && !finished.current) {
      finished.current = true;
      onFinish(state.moves);
    }
  }, [state, onFinish]);

  const columns = pairsFor(level) <= 8 ? 4 : 5;
  // 折り返す並びで縦横比（aspectRatio）を使うと、中身を置く高さと見た目の高さがずれ、記号が下に寄った。
  // そのため、画面の幅から 1 枚の幅と高さを数で求める。
  const { width } = useWindowDimensions();
  const cardWidth = Math.floor((width - SCREEN_PADDING * 2 - GAP * (columns - 1)) / columns);
  const cardHeight = Math.round(cardWidth / CARD_ASPECT);
  return (
    <Screen title={`神経衰弱（段階 ${level}）`} onBack={onQuit}>
      <Text style={styles.info}>
        手数 {state.moves} ・ {promoteMovesFor(level)} 手以内でそろえると次の段階へ
      </Text>
      <View style={styles.grid}>
        {state.deck.map((card) => {
          const open = state.faceUp.includes(card.id) || state.matched.includes(card.id);
          return (
            <Pressable
              key={card.id}
              accessibilityRole="button"
              accessibilityLabel={open ? card.symbol : '伏せたカード'}
              onPress={() => setState((s) => flip(s, card.id))}
              style={[
                styles.card,
                { width: cardWidth, height: cardHeight },
                open && styles.open,
                state.matched.includes(card.id) && styles.matched,
              ]}
            >
              <Text style={styles.symbol}>{open ? card.symbol : '？'}</Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  info: { fontSize: 16, color: colors.text, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, justifyContent: 'center' },
  card: {
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  open: { backgroundColor: colors.card },
  matched: { opacity: 0.5 },
  symbol: { fontSize: 28, color: '#FFFFFF' },
});
