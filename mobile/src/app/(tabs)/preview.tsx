/**
 * 通知プレビュー。表示中の日の通知が、ロック画面にどう見えるかを再現する。
 * 新しい通知（遅い時刻）が上に来るように並べる。
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatDay } from '@/logic/format';
import { distribute, wordsForDay } from '@/logic/schedule';
import { useAppStore } from '@/store/AppStore';

export default function PreviewScreen() {
  const { state, viewDay } = useAppStore();
  const insets = useSafeAreaInsets();
  const now = useClock();

  const buckets = state.notiEnabled ? distribute(state, wordsForDay(state, viewDay)).filter((b) => b.words.length) : [];

  return (
    <LinearGradient colors={['#3a4a6b', '#1d2438', '#10131c']} locations={[0, 0.6, 1]} style={[s.lock, { paddingTop: insets.top + 16 }]}>
      <Text style={s.date}>{formatDay(viewDay, { month: 'long', day: 'numeric', weekday: 'long' })}</Text>
      <Text style={s.clock}>{now.toLocaleTimeString('ja-JP', { hour: 'numeric', minute: '2-digit' })}</Text>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={s.notis}>
        {buckets.length === 0 ? (
          <View style={s.noti}>
            <Text style={{ textAlign: 'center' }}>通知はありません</Text>
          </View>
        ) : (
          [...buckets].reverse().map((b) => (
            <View key={b.time} style={s.noti}>
              <View style={s.head}>
                <View style={s.icon}>
                  <Text style={s.iconText}>W</Text>
                </View>
                <Text style={s.app}>WORD-NOTIFY</Text>
                <Text style={[s.app, { marginLeft: 'auto' }]}>{b.time}</Text>
              </View>
              <Text style={s.title}>今日の英単語</Text>
              {b.words.map((w) => (
                <Text key={w.id} style={s.body}>
                  {w.en} - {w.ja}
                </Text>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </LinearGradient>
  );
}

/** 現在時刻。30 秒ごとに更新する */
function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const s = StyleSheet.create({
  lock: { flex: 1, paddingHorizontal: 12 },
  date: { color: '#fff', opacity: 0.85, fontSize: 18, textAlign: 'center' },
  clock: { color: '#fff', fontSize: 84, fontWeight: '600', textAlign: 'center', letterSpacing: -2 },
  notis: { flexGrow: 1, justifyContent: 'flex-end', gap: 8, paddingVertical: 16 },
  noti: { backgroundColor: 'rgba(245,245,245,0.85)', borderRadius: 18, paddingVertical: 10, paddingHorizontal: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  icon: { width: 20, height: 20, borderRadius: 5, backgroundColor: '#0a84ff', alignItems: 'center', justifyContent: 'center' },
  iconText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  app: { fontSize: 12, color: '#555' },
  title: { fontSize: 14, fontWeight: '600', color: '#111' },
  body: { fontSize: 14, color: '#111' },
});
