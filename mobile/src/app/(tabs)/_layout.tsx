/**
 * 下のタブバー。ホーム / 単語帳 / 通知プレビュー / 設定 の 4 画面を切り替える。
 * 初回ガイドをまだ見ていなければ、先にガイドへ移動する。
 */
import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { colors } from '@/components/ui';
import { useAppStore } from '@/store/AppStore';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const icon = (name: IconName) =>
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    // タブバーから渡される色は常に文字列（tabBarActiveTintColor など）なので、Ionicons の型に合わせる
    return <Ionicons name={name} color={color as string} size={size} />;
  };

export default function TabLayout() {
  const { state } = useAppStore();
  if (!state.onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {/* tabBarButtonTestID は、動作確認ツールからタブをタップするための名前 */}
      <Tabs.Screen
        name="index"
        options={{ title: 'ホーム', headerTitle: '今日の単語', tabBarIcon: icon('home-outline'), tabBarButtonTestID: 'tab-home' }}
      />
      <Tabs.Screen name="decks" options={{ title: '単語帳', tabBarIcon: icon('book-outline'), tabBarButtonTestID: 'tab-decks' }} />
      <Tabs.Screen
        name="preview"
        options={{
          title: '通知プレビュー',
          headerShown: false,
          tabBarIcon: icon('notifications-outline'),
          tabBarButtonTestID: 'tab-preview',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: '設定', headerTitle: '通知設定', tabBarIcon: icon('settings-outline'), tabBarButtonTestID: 'tab-settings' }}
      />
    </Tabs>
  );
}
