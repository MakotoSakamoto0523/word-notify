/**
 * 画面で共通して使う見た目の部品。iOS の設定画面のような「白いカードに行が並ぶ」スタイル。
 */
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

/** 色。iOS の標準色に近い値 */
export const colors = {
  bg: '#f2f2f7',
  card: '#ffffff',
  text: '#1c1c1e',
  sub: '#6e6e73',
  line: '#e5e5ea',
  accent: '#0a84ff',
  green: '#34c759',
  orange: '#ff9500',
  red: '#ff3b30',
};

/** スクロールできる画面の土台 */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

/** セクションの小さな見出し */
export function SectionHeader({ children }: { children: ReactNode }) {
  return <Text style={styles.sectionHeader}>{children}</Text>;
}

/** 白い角丸の箱 */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** カードの中の 1 行。最後の行以外には下線を引く（last で消す） */
export function Row({ children, last, onPress }: { children: ReactNode; last?: boolean; onPress?: () => void }) {
  const style = [styles.row, last && styles.rowLast];
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [...style, pressed && styles.rowPressed]}>
        {children}
      </Pressable>
    );
  }
  return <View style={style}>{children}</View>;
}

/** 「新規」「復習」のラベル。新規は青、復習はオレンジ */
export function Pill({ label, kind }: { label: string; kind: 'new' | 'review' }) {
  return (
    <View style={[styles.pill, { backgroundColor: kind === 'new' ? colors.accent : colors.orange }]}>
      <Text style={styles.pillText}>{label}</Text>
    </View>
  );
}

/** 「データがありません」などの空表示 */
export function Empty({ children }: { children: ReactNode }) {
  return <Text style={styles.empty}>{children}</Text>;
}

/** 英単語と日本語訳を 2 段で表示する */
export function WordText({ en, ja }: { en: string; ja: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.wordEn}>{en}</Text>
      <Text style={styles.sub}>{ja}</Text>
    </View>
  );
}

/** ボタン。variant: solid = 青い塗りつぶし / ghost = 青い文字 / danger = 赤い文字 */
export function Button({
  title,
  onPress,
  variant = 'solid',
  testID,
}: {
  title: string;
  onPress: () => void;
  variant?: 'solid' | 'ghost' | 'danger';
  /** 自動テストや動作確認ツールから、このボタンを見つけるための名前 */
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      style={({ pressed }) => [variant === 'solid' ? styles.btnSolid : styles.btnText, pressed && { opacity: 0.6 }]}
    >
      <Text
        style={[
          styles.btnLabel,
          { color: variant === 'solid' ? '#fff' : variant === 'danger' ? colors.red : colors.accent },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenContent: { padding: 16, paddingBottom: 40 },
  sectionHeader: { fontSize: 13, color: colors.sub, marginTop: 20, marginBottom: 6, marginHorizontal: 16 },
  card: { backgroundColor: colors.card, borderRadius: 12, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    minHeight: 44,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  rowLast: { borderBottomWidth: 0 },
  rowPressed: { backgroundColor: '#e5e5ea' },
  pill: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  pillText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  empty: { padding: 24, textAlign: 'center', color: colors.sub },
  wordEn: { fontSize: 16, fontWeight: '600', color: colors.text },
  sub: { fontSize: 13, color: colors.sub },
  text: { fontSize: 16, color: colors.text },
  btnSolid: { backgroundColor: colors.accent, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center' },
  btnText: { paddingVertical: 6, paddingHorizontal: 8 },
  btnLabel: { fontSize: 16, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 16,
    backgroundColor: '#fff',
    color: colors.text,
  },
});
