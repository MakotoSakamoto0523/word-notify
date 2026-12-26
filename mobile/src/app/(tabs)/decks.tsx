/**
 * 単語帳の一覧。CSV の取り込み、通知の対象にするかの切り替え、削除ができる。
 * 行をタップすると、その単語帳の単語一覧（deck/[id]）を開く。
 */
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';

import { Button, Card, Empty, Row, Screen, styles as ui } from '@/components/ui';
import { wordsFromCSV } from '@/logic/csv';
import { useAppStore } from '@/store/AppStore';

export default function DecksScreen() {
  const { state, viewDay, actions } = useAppStore();
  const [message, setMessage] = useState('');

  /** ファイルアプリから CSV を選んで取り込む */
  const importCSV = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'text/plain'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const text = await new File(asset.uri).text();
      const parsed = wordsFromCSV(text, (n) => `${actions.newId()}-${n}`);
      if (!parsed.ok) {
        setMessage(`エラー: ${parsed.error}`);
        return;
      }
      // ファイル名から .csv を取り除いて単語帳の名前にする。表示中の日から使い始める
      actions.addDeck(asset.name.replace(/\.csv$/i, ''), parsed.words, viewDay);
      setMessage(
        `${parsed.words.length} 語を取り込みました` + (parsed.skipped ? `（空欄・重複 ${parsed.skipped} 行をスキップ）` : ''),
      );
    } catch (e) {
      setMessage(`エラー: ファイルを読み込めませんでした（${String(e)}）`);
    }
  };

  const confirmDelete = (id: string, name: string) =>
    Alert.alert('単語帳を削除', `「${name}」を削除しますか？`, [
      { text: 'キャンセル', style: 'cancel' },
      { text: '削除', style: 'destructive', onPress: () => actions.removeDeck(id) },
    ]);

  return (
    <Screen>
      <Card>
        {state.decks.length === 0 ? (
          <Empty>単語帳がありません。CSV を取り込んでください。</Empty>
        ) : (
          state.decks.map((d, i) => (
            <Row key={d.id} last={i === state.decks.length - 1} onPress={() => router.push({ pathname: '/deck/[id]', params: { id: d.id } })}>
              <View style={{ flex: 1 }}>
                <Text style={ui.wordEn}>{d.name}</Text>
                <Text style={ui.sub}>{d.words.length} 語 ›</Text>
              </View>
              {/* 通知の対象にするか */}
              <Switch value={d.enabled} onValueChange={(on) => actions.toggleDeck(d.id, on)} accessibilityLabel="通知の対象" />
              <Button title="削除" variant="danger" onPress={() => confirmDelete(d.id, d.name)} />
            </Row>
          ))
        )}
      </Card>

      <View style={{ marginTop: 12 }}>
        <Button title="CSV を取り込む" onPress={importCSV} />
      </View>
      <Text style={[ui.sub, { marginTop: 8, marginHorizontal: 4 }]}>
        形式（暫定）: english,japanese,part_of_speech,example（1 行目はヘッダー、UTF-8）
      </Text>
      {message ? <Text style={[ui.sub, { marginTop: 4, marginHorizontal: 4 }]}>{message}</Text> : null}
    </Screen>
  );
}
