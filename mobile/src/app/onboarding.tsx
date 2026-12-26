/**
 * 初回ガイド。アプリの説明を 3 ページ見せ、最後に iOS の通知許可ダイアログを出す。
 */
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, colors } from '@/components/ui';
import { useAppStore } from '@/store/AppStore';

const PAGES = [
  { emoji: '📚', title: '開かなくても、覚えられる', body: '毎日決まった時間に、英単語と日本語訳が通知で届きます。通知を見るだけで OK。' },
  { emoji: '🧠', title: '忘却曲線に沿って復習', body: '新しい単語は 3 日続けて出題。そのあと 4・7・14・30 日目にもう一度届きます。' },
  { emoji: '🔔', title: '通知を許可してください', body: '通知がこのアプリのすべてです。次に出る確認で「許可」を選んでください。', button: '通知を許可する' },
];

export default function OnboardingScreen() {
  const { actions } = useAppStore();
  const [step, setStep] = useState(0);
  const page = PAGES[step];
  const isLast = step === PAGES.length - 1;

  const next = async () => {
    if (!isLast) {
      setStep(step + 1);
      return;
    }
    // 通知の許可を求める。拒否されても、ガイドは閉じて先に進める（あとで iOS の設定から許可できる）
    try {
      await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: true, allowSound: true } });
    } catch (e) {
      console.warn('通知の許可を求められませんでした', e);
    }
    actions.finishOnboarding();
    // 戻れる画面があれば戻り（設定から開いた場合）、なければホームへ
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <SafeAreaView style={s.container}>
      <View style={s.body}>
        <Text style={s.emoji}>{page.emoji}</Text>
        <Text style={s.title}>{page.title}</Text>
        <Text style={s.text}>{page.body}</Text>
        <Text style={s.step}>
          {step + 1} / {PAGES.length}
        </Text>
      </View>
      <Button title={page.button ?? '次へ'} onPress={next} testID="onboarding-next" />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: 24 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  emoji: { fontSize: 64 },
  title: { fontSize: 26, fontWeight: '700', color: colors.text, textAlign: 'center' },
  text: { fontSize: 16, color: colors.sub, textAlign: 'center', lineHeight: 24 },
  step: { fontSize: 13, color: colors.sub },
});
