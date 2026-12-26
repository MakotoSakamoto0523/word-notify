/**
 * 単語一覧。検索・追加・削除ができ、各単語が今どの段階（未登場 / N日目 / 卒業）かも表示する。
 * URL の [id] が単語帳の id（例: /deck/sample）。
 */
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, Empty, Row, SectionHeader, WordText, colors, styles as ui } from '@/components/ui';
import { wordStage, type WordStage } from '@/logic/schedule';
import { useAppStore } from '@/store/AppStore';

function stageText(stage: WordStage): string {
  switch (stage.kind) {
    case 'pending':
      return '未登場';
    case 'future':
      return `${stage.inDays}日後に登場`;
    case 'graduated':
      return '卒業';
    case 'learning':
      return `${stage.diff}日目`;
  }
}

export default function DeckWordsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, viewDay, actions } = useAppStore();
  const deck = state.decks.find((d) => d.id === id);
  const [query, setQuery] = useState('');
  const [en, setEn] = useState('');
  const [ja, setJa] = useState('');

  // 英語は大文字・小文字を区別せず、日本語はそのまま部分一致で検索する
  const list = useMemo(() => {
    if (!deck) return [];
    const q = query.trim().toLowerCase();
    return deck.words
      .filter((w) => !q || w.en.toLowerCase().includes(q) || w.ja.includes(q))
      .sort((a, b) => a.order - b.order);
  }, [deck, query]);

  if (!deck) return <Empty>単語帳が見つかりません</Empty>;

  const add = () => {
    if (!en.trim() || !ja.trim()) {
      Alert.alert('英単語と日本語訳を入力してください');
      return;
    }
    actions.addWord(deck.id, en.trim(), ja.trim());
    setEn('');
    setJa('');
  };

  return (
    <>
      <Stack.Screen options={{ title: deck.name }} />
      {/* 単語が多くても軽く動くように、画面に見えている行だけを描く FlatList を使う */}
      <FlatList
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        data={list}
        keyExtractor={(w) => w.id}
        ListHeaderComponent={
          <TextInput style={[ui.input, { marginBottom: 12 }]} placeholder="検索" value={query} onChangeText={setQuery} clearButtonMode="while-editing" />
        }
        renderItem={({ item, index }) => (
          <View style={[s.item, index === 0 && s.first, index === list.length - 1 && s.lastItem]}>
            <Row last={index === list.length - 1}>
              <WordText en={item.en} ja={item.ja} />
              <Text style={ui.sub}>{stageText(wordStage(item, viewDay, state.intervals))}</Text>
              <Pressable onPress={() => actions.removeWord(deck.id, item.id)} hitSlop={8} accessibilityLabel={`${item.en} を削除`}>
                <Text style={{ color: colors.red, fontSize: 16 }}>✕</Text>
              </Pressable>
            </Row>
          </View>
        )}
        ListEmptyComponent={
          <Card>
            <Empty>単語がありません</Empty>
          </Card>
        }
        ListFooterComponent={
          <>
            <SectionHeader>単語を追加</SectionHeader>
            <Card style={{ padding: 12, gap: 8 }}>
              <TextInput style={ui.input} placeholder="英単語（例: persistent）" value={en} onChangeText={setEn} autoCapitalize="none" autoCorrect={false} />
              <TextInput style={ui.input} placeholder="日本語訳（例: 粘り強い）" value={ja} onChangeText={setJa} />
              <Button title="追加" onPress={add} />
            </Card>
          </>
        }
      />
    </>
  );
}

// FlatList の各行を、つなげて 1 枚のカードに見せるための角丸
const s = StyleSheet.create({
  item: { backgroundColor: colors.card, overflow: 'hidden' },
  first: { borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  lastItem: { borderBottomLeftRadius: 12, borderBottomRightRadius: 12 },
});
