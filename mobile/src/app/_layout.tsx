/**
 * ルートのレイアウト（アプリ全体の入れ物）。
 *   ・AppStoreProvider で全画面にデータを渡す
 *   ・Stack（画面を積み重ねるナビゲーション）に、タブ・単語一覧・初回ガイドを登録する
 */
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/components/ui';
import { AppStoreProvider } from '@/store/AppStore';

export default function RootLayout() {
  return (
    <AppStoreProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.bg }, headerBackTitle: '戻る' }}>
        {/* 下のタブで切り替える 4 画面。タブ側にヘッダーがあるので、ここでは出さない */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* 単語一覧。タイトルは画面側で単語帳の名前に変える */}
        <Stack.Screen name="deck/[id]" options={{ title: '単語一覧' }} />
        {/* 初回ガイド。全画面で表示し、スワイプで閉じられないようにする */}
        <Stack.Screen name="onboarding" options={{ presentation: 'fullScreenModal', headerShown: false, gestureEnabled: false }} />
      </Stack>
    </AppStoreProvider>
  );
}
