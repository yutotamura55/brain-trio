import { ReactNode, useEffect } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** 画面の本文の左右の余白。 */
export const SCREEN_PADDING = 16;

export const colors = {
  background: '#F4F7FB',
  card: '#FFFFFF',
  text: '#1F2937',
  subtle: '#6B7280',
  primary: '#2563EB',
  good: '#16A34A',
  bad: '#DC2626',
  sky: '#BFDBFE',
};

export function Screen({ title, onBack, children }: { title: string; onBack?: () => void; children: ReactNode }) {
  useEffect(() => {
    if (onBack === undefined) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        {onBack !== undefined && (
          <Pressable accessibilityRole="button" onPress={onBack} style={styles.back} hitSlop={12}>
            <Text style={styles.backText}>‹ もどる</Text>
          </Pressable>
        )}
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      </View>
      <View style={styles.body}>{children}</View>
    </SafeAreaView>
  );
}

export function Button({
  label,
  onPress,
  disabled = false,
  kind = 'primary',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  kind?: 'primary' | 'secondary';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === 'secondary' && styles.buttonSecondary,
        (pressed || disabled) && styles.buttonDim,
      ]}
    >
      <Text style={[styles.buttonText, kind === 'secondary' && styles.buttonTextSecondary]}>{label}</Text>
    </Pressable>
  );
}

/** 最後の記録の保存が失敗したことを知らせる。次の保存が成功すると消える。 */
export function SaveFailedNotice() {
  return (
    <Text style={styles.saveFailed} accessibilityRole="alert">
      記録を保存できませんでした。もう一度遊ぶと、そのときにまとめて保存します。このまま閉じると、今回の記録が消えることがあります。
    </Text>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  back: { paddingVertical: 4 },
  backText: { fontSize: 16, color: colors.primary },
  title: { flex: 1, fontSize: 22, fontWeight: 'bold', color: colors.text },
  body: { flex: 1, paddingHorizontal: SCREEN_PADDING, paddingBottom: 16 },
  saveFailed: { fontSize: 14, color: colors.bad, marginBottom: 12 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  buttonSecondary: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primary },
  buttonDim: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  buttonTextSecondary: { color: colors.primary },
});
