# auto-transcribe-to-gdocs

カロミル（栄養管理アプリ）のスクリーンショットと手書き日記の画像を、Gemini APIで自動文字起こししてGoogle Docsに追記するGoogle Apps Scriptです。

蓄積したデータはNotebookLMに読み込ませて、栄養傾向の分析や日記の振り返りに活用しています。

## 機能

- **カロミル自動記録**: カロミルのスクリーンショットをGoogle Driveの指定フォルダに入れると、栄養データを読み取りGoogle Docsに追記
- **手書き日記文字起こし**: 日記の写真をGoogle Driveの指定フォルダに入れると、手書き文字を忠実に文字起こししてGoogle Docsに追記
- 処理済みの画像は自動でゴミ箱へ移動

## 使い方

1. Google Driveに以下の4つを用意する
   - カロミル用の画像投入フォルダ
   - カロミルデータ保存用のGoogle Doc
   - 日記用の画像投入フォルダ
   - 日記保存用のGoogle Doc

2. [Google Apps Script](https://script.google.com/) で新しいプロジェクトを作成し、`main.gs`のコードを貼り付ける

3. スクリプトプロパティに以下を設定する（プロジェクトの設定 → スクリプトプロパティ）

| プロパティ名 | 値 |
|------------|---|
| `API_KEY` | Gemini APIキー |
| `CALOMEAL_FOLDER_ID` | カロミル用フォルダのID |
| `CALOMEAL_DOC_ID` | カロミルデータ保存用DocのID |
| `DIARY_FOLDER_ID` | 日記用フォルダのID |
| `DIARY_DOC_ID` | 日記保存用DocのID |

> フォルダID・DocIDはGoogle DriveやDocsのURLの末尾の文字列です

4. トリガーを設定する（時間主導型・任意の間隔）
   - カロミル用: `checkAndProcess`
   - 日記用: `checkAndProcessDiary`

5. 画像をそれぞれのフォルダに入れると自動で処理される

## 技術構成

- Google Apps Script
- Gemini API（`gemini-2.5-flash`）
- Google Drive API
- Google Docs API

## 注意事項

- Gemini APIの無料枠には利用制限があります。503エラーが出た場合は時間をおいて再実行してください
- 処理済み画像はゴミ箱に移動されます（完全削除ではない）
