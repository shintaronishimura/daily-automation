// ============================================================
// カロミル栄養管理＋手書き日記 文字起こし自動化スクリプト
// ============================================================

// ============================================================
// カロミル設定
// ============================================================
const CONFIG = {
  FOLDER_ID: PropertiesService.getScriptProperties().getProperty('CALOMEAL_FOLDER_ID'),
  DOC_ID: PropertiesService.getScriptProperties().getProperty('CALOMEAL_DOC_ID'),
  GEMINI_API_KEY: PropertiesService.getScriptProperties().getProperty('API_KEY'),
};

// ============================================================
// 日記設定
// ============================================================
const DIARY_CONFIG = {
  FOLDER_ID: PropertiesService.getScriptProperties().getProperty('DIARY_FOLDER_ID'),
  DOC_ID: PropertiesService.getScriptProperties().getProperty('DIARY_DOC_ID'),
  GEMINI_API_KEY: PropertiesService.getScriptProperties().getProperty('API_KEY'),
};

// ============================================================
// 共通: Gemini APIを呼び出す
// ============================================================
function callGeminiAPI(file, prompt, apiKey) {
  const blob = file.getBlob();
  const imageData = Utilities.base64Encode(blob.getBytes());
  const mimeType = blob.getContentType();

  const payload = {
    contents: [{
      parts: [
        { text: prompt },
        { inline_data: { mime_type: mimeType, data: imageData } }
      ]
    }]
  };

  const apiResponse = UrlFetchApp.fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    }
  );

  const result = JSON.parse(apiResponse.getContentText());
  if (!result.candidates || !result.candidates[0]) {
    throw new Error('Gemini APIエラー: ' + apiResponse.getContentText());
  }
  return result.candidates[0].content.parts[0].text;
}

// ============================================================
// 共通: フォルダ内の画像を処理する
// ============================================================
function processFolder(folderId, transcribeFn, appendFn, label) {
  const folder = DriveApp.getFolderById(folderId);
  const files = folder.getFiles();

  while (files.hasNext()) {
    const file = files.next();
    if (!file) continue;

    const mimeType = file.getMimeType();
    Logger.log(`${label}検出: ${file.getName()} / ${mimeType}`);

    if (mimeType.startsWith('image/') || mimeType === 'application/octet-stream') {
      try {
        Logger.log('処理開始: ' + file.getName());
        const text = transcribeFn(file);
        appendFn(text);
        file.setTrashed(true);
        Logger.log('処理完了・削除: ' + file.getName());
        Utilities.sleep(4000); // レート制限対策
      } catch (e) {
        Logger.log('エラー: ' + e.message);
      }
    }
  }
}

// ============================================================
// カロミル: メイン関数（トリガーで実行）
// ============================================================
function checkAndProcess() {
  processFolder(
    CONFIG.FOLDER_ID,
    transcribeWithGemini,
    appendToDoc,
    'カロミル'
  );
}

// ============================================================
// カロミル: Geminiで栄養データを文字起こし
// ============================================================
function transcribeWithGemini(file) {
  const prompt = `このカロミルのスクリーンショットから栄養データを読み取り、
以下のフォーマットのみ出力してください。余計な文章は不要です。

---
〇月〇日（〇曜日）
カロリー：〇〇 / 〇〇kcal
たんぱく質：〇〇 / 〇〇g
脂質：〇〇 / 〇〇g
炭水化物：〇〇 / 〇〇g
糖質：〇〇 / 〇〇g
食物繊維：〇〇 / 〇〇g
塩分：〇〇 / 〇〇g
---`;

  return callGeminiAPI(file, prompt, CONFIG.GEMINI_API_KEY);
}

// ============================================================
// カロミル: Googleドキュメントに追記
// ============================================================
function appendToDoc(text) {
  const doc = DocumentApp.openById(CONFIG.DOC_ID);
  const body = doc.getBody();
  body.appendParagraph(text);
  doc.saveAndClose();
}

// ============================================================
// 日記: メイン関数（トリガーで実行）
// ============================================================
function checkAndProcessDiary() {
  processFolder(
    DIARY_CONFIG.FOLDER_ID,
    transcribeDiaryWithGemini,
    appendToDiaryDoc,
    '日記'
  );
}

// ============================================================
// 日記: Geminiで手書き日記を文字起こし（年はファイル作成日から取得）
// ============================================================
function transcribeDiaryWithGemini(file) {
  const year = file.getDateCreated().getFullYear();

  const prompt = `この画像は手書きの日記です。以下のルールに厳密に従って文字起こししてください。

【ルール】
- 書かれている文字を一字一句忠実に書き起こす
- 誤字・脱字・口語表現もそのまま残す（勝手に修正しない）
- 日付欄（月・日・曜日）は1行目に「${year}年〇月〇日（〇曜日）」の形式でまとめる
- 年は必ず「${year}年」と記載すること（画像内に年の記載がなくても${year}を使う）
- 日付の下に空行を1行入れて、本文を続ける
- 余計な説明、前置き、コードブロック記号（\`\`\`）は一切出力しない
- 読み取れない文字がある場合のみ「□」で表記する

【出力フォーマット例】
${year}年1月19日（月曜日）

今日から3年日記が2冊目になった。〜本文〜`;

  return callGeminiAPI(file, prompt, DIARY_CONFIG.GEMINI_API_KEY);
}

// ============================================================
// 日記: Googleドキュメントに追記
// ============================================================
function appendToDiaryDoc(text) {
  const doc = DocumentApp.openById(DIARY_CONFIG.DOC_ID);
  const body = doc.getBody();
  body.appendParagraph(text);
  body.appendParagraph(''); // 日記同士の区切りに空行
  doc.saveAndClose();
}
