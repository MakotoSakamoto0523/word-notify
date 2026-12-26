/**
 * ホーム画面。表示中の日に出題する単語を、通知の時刻ごとに表示する。
 * 「前の日 / 次の日」で日付を動かすと、復習スケジュールに沿って出題が変わる（テスト用）。
 */
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, Empty, Pill, Row, Screen, SectionHeader, WordText, colors, styles as ui } from '@/components/ui';
import { formatDay } from '@/logic/format';
import { distribute, progress, stageLabel, wordsForDay } from '@/logic/schedule';
import { useAppStore } from '@/store/AppStore';

export default function HomeScreen() {
  const { state, viewDay, actions } = useAppStore();
  const words = wordsForDay(state, viewDay);
  const buckets = distribute(state, words);
  const p = progress(state, viewDay);
  const pct = p.total ? Math.round((p.started / p.total) * 100) : 0;

  return (
    <Screen>
      {/* 日付の切り替え */}
      <View style={s.dayNav}>
        <Button title="‹ 前の日" variant="ghost" onPress={() => actions.shiftDay(-1)} testID="day-prev" />
        <Text style={ui.sub} onPress={actions.resetDay}>
          {formatDay(viewDay, { month: 'numeric', day: 'numeric', weekday: 'short' })}
          {state.dayOffset === 0 ? '（今日）' : ''}
        </Text>
        <Button title="次の日 ›" variant="ghost" onPress={() => actions.shiftDay(1)} testID="day-next" />
      </View>

      {/* 新規・復習・卒業の数 */}
      <View style={s.stats}>
        <Stat num={words.filter((w) => w.diff === 0).length} label="新規" />
        <Stat num={words.filter((w) => w.diff > 0).length} label="復習" />
        <Stat num={p.graduated} label="卒業" />
      </View>

      {/* 通知の時刻ごとの単語 */}
      {!state.notiEnabled ? (
        <EmptySection title="通知" text="通知はオフです" />
      ) : buckets.length === 0 ? (
        <EmptySection title="通知" text="通知する時刻がありません" />
      ) : (
        buckets.map((b) => (
          <View key={b.time}>
            <SectionHeader>{b.time} の通知</SectionHeader>
            <Card>
              {b.words.length === 0 ? (
                <Empty>この時刻に出す単語はありません</Empty>
              ) : (
                b.words.map((w, i) => (
                  <Row key={w.id} last={i === b.words.length - 1}>
                    <WordText en={w.en} ja={w.ja} />
                    <Pill label={stageLabel(w.diff)} kind={w.diff === 0 ? 'new' : 'review'} />
                  </Row>
                ))
              )}
            </Card>
          </View>
        ))
      )}

      {/* 全体の進捗 */}
      <SectionHeader>全体の進捗</SectionHeader>
      <Card style={{ padding: 16 }}>
        <View style={s.progressHead}>
          <Text style={ui.text}>
            {p.started} / {p.total} 語に出会った
          </Text>
          <Text style={ui.sub}>{pct}%</Text>
        </View>
        <View style={s.bar}>
          <View style={[s.barFill, { width: `${pct}%` }]} />
        </View>
      </Card>
    </Screen>
  );
}

function Stat({ num, label }: { num: number; label: string }) {
  return (
    <Card style={s.stat}>
      <Text style={s.statNum}>{num}</Text>
      <Text style={ui.sub}>{label}</Text>
    </Card>
  );
}

function EmptySection({ title, text }: { title: string; text: string }) {
  return (
    <>
      <SectionHeader>{title}</SectionHeader>
      <Card>
        <Empty>{text}</Empty>
      </Card>
    </>
  );
}

const s = StyleSheet.create({
  dayNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, padding: 12, alignItems: 'center' },
  statNum: { fontSize: 22, fontWeight: '700', color: colors.text },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between' },
  bar: { height: 6, backgroundColor: colors.line, borderRadius: 3, overflow: 'hidden', marginTop: 8 },
  barFill: { height: '100%', backgroundColor: colors.green },
});
