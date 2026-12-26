/**
 * 通知設定。通知のオン・オフ、通知する時刻、1 日の新しい単語数、出題順、復習する日を変える。
 */
import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { Button, Card, Empty, Row, Screen, SectionHeader, colors, styles as ui } from '@/components/ui';
import { parseIntervals } from '@/logic/schedule';
import type { IntroOrder } from '@/logic/types';
import { useAppStore } from '@/store/AppStore';

/** "HH:MM" ⇔ Date の変換（時刻ピッカーは Date でやり取りするため） */
const toDate = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
};
const toTime = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function SettingsScreen() {
  const { state, actions } = useAppStore();

  // 文字入力の欄は、入力中だけ手元の下書き（draft）を持ち、入力を終えたときに検証して保存する。
  // 下書きが null のときは、保存済みの値をそのまま表示する
  const [newPerDayDraft, setNewPerDayDraft] = useState<string | null>(null);
  const [intervalsDraft, setIntervalsDraft] = useState<string | null>(null);

  const commitNewPerDay = () => {
    if (newPerDayDraft !== null) actions.setNewPerDay(Number(newPerDayDraft));
    setNewPerDayDraft(null);
  };

  const commitIntervals = () => {
    const parsed = intervalsDraft === null ? null : parseIntervals(intervalsDraft);
    setIntervalsDraft(null); // 読めなかった場合は、保存済みの値の表示に戻る
    if (!parsed) return;
    if (!parsed.includes(0)) {
      // 0 日目がないと、新しい単語が導入日に出題されない
      Alert.alert('0 日目を含めてください', '0 日目がないと、新しい単語が最初に出題されません。');
      return;
    }
    actions.setIntervals(parsed);
  };

  const confirmReset = () =>
    Alert.alert('データを初期化', 'すべてのデータを初期化しますか？', [
      { text: 'キャンセル', style: 'cancel' },
      { text: '初期化', style: 'destructive', onPress: actions.resetAll },
    ]);

  return (
    <Screen>
      <Card>
        <Row last>
          <Text style={ui.text}>通知</Text>
          <Switch value={state.notiEnabled} onValueChange={actions.setNotiEnabled} />
        </Row>
      </Card>

      <SectionHeader>通知する時刻</SectionHeader>
      <Card>
        {state.slots.length === 0 ? (
          <Empty>時刻がありません</Empty>
        ) : (
          state.slots.map((slot, i) => (
            <Row key={i} last={i === state.slots.length - 1}>
              {/* iOS の標準の時刻ピッカー（タップすると時刻を選べる） */}
              <DateTimePicker
                mode="time"
                display="compact"
                value={toDate(slot.time)}
                onValueChange={(_, date) => actions.updateSlot(i, { time: toTime(date) })}
                locale="ja-JP"
              />
              <View style={s.rowRight}>
                <Switch value={slot.on} onValueChange={(on) => actions.updateSlot(i, { on })} />
                <Pressable onPress={() => actions.removeSlot(i)} hitSlop={8} accessibilityLabel={`${slot.time} を削除`}>
                  <Text style={{ color: colors.red, fontSize: 16 }}>✕</Text>
                </Pressable>
              </View>
            </Row>
          ))
        )}
      </Card>
      <View style={{ alignItems: 'flex-start', marginTop: 4 }}>
        <Button title="＋ 時刻を追加" variant="ghost" onPress={actions.addSlot} />
      </View>

      <SectionHeader>出題</SectionHeader>
      <Card>
        <Row>
          <Text style={ui.text}>1 日の新しい単語数</Text>
          <TextInput
            style={[ui.input, s.num]}
            keyboardType="number-pad"
            value={newPerDayDraft ?? String(state.newPerDay)}
            onChangeText={setNewPerDayDraft}
            onEndEditing={commitNewPerDay}
          />
        </Row>
        <Row>
          <Text style={ui.text}>新しい単語の順番</Text>
          <Segmented
            value={state.introOrder}
            options={[
              { value: 'csv', label: 'CSV の順' },
              { value: 'random', label: 'ランダム' },
            ]}
            onChange={actions.setIntroOrder}
          />
        </Row>
        <Row last>
          <View style={{ flex: 1 }}>
            <Text style={ui.text}>復習する日</Text>
            <Text style={ui.sub}>導入日を 0 日目とした日数</Text>
          </View>
          <TextInput
            style={[ui.input, { width: 150 }]}
            value={intervalsDraft ?? state.intervals.join(', ')}
            onChangeText={setIntervalsDraft}
            onEndEditing={commitIntervals}
            keyboardType="numbers-and-punctuation"
          />
        </Row>
      </Card>
      <Text style={[ui.sub, { marginTop: 8, marginHorizontal: 4 }]}>既定: 0, 1, 2（3 日連続）→ 4, 7, 14, 30 日目に復習</Text>

      <SectionHeader>その他</SectionHeader>
      <Card>
        <Row onPress={() => router.push('/onboarding')}>
          <Text style={{ color: colors.accent, fontSize: 16 }}>初回ガイドを表示</Text>
        </Row>
        <Row last onPress={confirmReset}>
          <Text style={{ color: colors.red, fontSize: 16 }}>データを初期化</Text>
        </Row>
      </Card>
    </Screen>
  );
}

/** iOS 風の 2 択の切り替え（セグメント） */
function Segmented({
  value,
  options,
  onChange,
}: {
  value: IntroOrder;
  options: { value: IntroOrder; label: string }[];
  onChange: (v: IntroOrder) => void;
}) {
  return (
    <View style={s.seg}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segItem, value === o.value && s.segActive]}>
          <Text style={{ fontSize: 13, fontWeight: value === o.value ? '600' : '400', color: colors.text }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  num: { width: 64, textAlign: 'right' },
  seg: { flexDirection: 'row', backgroundColor: '#e9e9eb', borderRadius: 8, padding: 2 },
  segItem: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 6 },
  segActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
});
