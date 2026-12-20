# word-notify

アプリを開かなくても、通知を見るだけで英単語を覚えられる iOS アプリ。

忘却曲線に基づく間隔（0・1・2・4・7・14・30 日目など）で、英単語と日本語訳をプッシュ通知で届けます。

## 構成（予定）
- アプリ: React Native (Expo) / TypeScript
- サーバー: AWS（API Gateway, Lambda, DynamoDB, EventBridge）→ APNs

## ドキュメント
- [要件定義書](requirements.md)

## ステータス
要件定義中（ドラフト）。

## ライセンス
[MIT](LICENSE)
