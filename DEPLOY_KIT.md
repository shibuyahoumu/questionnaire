# 質問シート入力フォーム 導入キット（Claude向け・1ファイル完結）

> **このファイルを受け取ったClaudeへ**
> あなたは、事務所の担当者（以下「担当者」）と一緒に、依頼者向け「質問シート入力フォーム」を導入します。
> 必要な情報はこのファイルにすべて入っています。上から順に進めてください。
> まず「0. 最初に担当者へ確認すること」を行い、その答えを控えてから手順1に進みます。

---

## 仕組み

```
依頼者のスマホ/PC
  └─ フォーム（GitHub Pages で公開した index.html）に入力して送信
        └─ POST → GAS（Google Apps Script）ウェブアプリ /exec
              ├─ Googleスプレッドシートに記録（「受信一覧」に1行＋「氏名_日時」シート）
              └─ 通知先へメール（回答全文）
```

- フォームの元データ：公開リポジトリの `index.html`（約26万字。このファイルには入れていません。取得方法は手順6）。
- GASコード：このファイルの末尾「付録A」に全文を入れています。

---

## 守ること（Claude向け）

- **パスワード・2段階認証コードは、Claudeが入力したり受け取ったりしない。** ログイン画面では担当者に入力してもらい、完了を確認してから続ける。
- **操作してよいのは、導入先事務所のアカウントだけ。** ほかの事務所のアカウント・スプレッドシート・URLには、アクセスも書き込みもしない。
- **テストは架空のデータだけで行う。** 実在の依頼者の情報は入れない。
- 権限の承認画面では、求められている権限の内容を担当者に伝え、了承を得てから進める。
- テストで作られたデータ（行・シート・ファイル）は、担当者の了承を得てから削除する。
- 想定外のことが起きたら、推測で進めない。状況を担当者に伝え、指示を仰ぐ。
- **公開リポジトリには、実際のスプレッドシートIDと通知先アドレスを入れたGASコードを置かない。**
- Claudeが画面を操作できない環境（claude.ai のチャット、クラウド上のClaude Codeなど）では、画面の操作は担当者にお願いし、Claudeは案内・コードの作成・チェックを担当する。どの操作を誰が行うかを最初に担当者と決める。

---

## 0. 最初に担当者へ確認すること

| # | 項目 | 例 | 用途 |
|---|---|---|---|
| P1 | 事務所の正式名称 | ○○法務事務所 | 印刷シートの末尾「── 以上、{事務所名} ──」 |
| P2 | 士業の表記 | 司法書士／弁護士 | 画面の「{士業}記入欄」「担当{士業}にデータが届きました」など |
| P3 | 通知先メールアドレス | info@example.jp | GASの2行目。**回答全文が届くので、事務所の管理下のアドレスにする** |
| P4 | 使うGoogleアカウント | P3と同じがおすすめ | スプレッドシート・GASの持ち主。権限の承認もこのアカウントで行う |
| P5 | 使うGitHubアカウント | 事務所用に作ったもの | フォームの公開に使う |
| P6 | リポジトリ名 | questionnaire | 公開URLは `https://{アカウント}.github.io/{リポジトリ名}/` になる |

あわせて、**Google と GitHub の2段階認証が有効か**を確認する。有効でなければ、運用開始の前に設定してもらう（依頼者の要配慮情報が集まるアカウントのため）。

---

## 1. スプレッドシート（担当者の操作）

1. **シークレットウィンドウ**で、P4のアカウント**だけ**にログインしてもらう（ほかのアカウントが混ざると、権限の承認で取り違えやすい）。
2. `https://sheets.new` を開き、名前を「**質問シート回答**」にする。
3. URLを貼ってもらい、`/d/` と `/edit` の間の文字列（スプレッドシートID）を控える。

## 2. GAS（担当者の操作／コードはClaudeが用意）

1. Claudeが付録Aのコードの **1行目と2行目だけ**を差し替えたものを作って渡す。3行目以降は1文字も変えない。
   ```
   const SHEET_ID = '{手順1のID}';
   const NOTIFY_EMAIL = '{P3のアドレス}';
   ```
2. スプレッドシートの「拡張機能」→「Apps Script」を開く。
3. 最初から入っている `function myFunction() {…}` を全部消し、差し替え済みのコードを全文貼り付けて保存する。
4. 歯車「プロジェクトの設定」→ タイムゾーンを **(GMT+09:00) 日本標準時 - 東京**（Asia/Tokyo）にする。

## 3. 権限の承認と家計表処理のテスト

1. 担当者に、求められる権限を伝えて了承を得る。
   - スプレッドシートの閲覧と編集
   - Googleドライブのファイルの作成と削除（Excelの保存と一時ファイルの削除）
   - Gmailでのメール送信
   - 外部サービスへの接続（Excel変換）
2. 関数 `testKakeibo` を選んで「実行」する。「Googleはこのアプリを確認していません」と出たら「詳細」→「（プロジェクト名）（安全ではないページ）に移動」→「許可」。アカウントはP4を選ぶ。
3. 実行ログに `ok` と出ることを確認する。
4. 確認してもらうこと
   - 「家計表受信一覧」シートに、テスト太郎の行が1行ある
   - Driveの「家計表」フォルダに `家計表_テスト太郎_….xlsx` がある
   - P3に件名「【家計表】テスト太郎 様より送信されました」のメールが届いている
   - （ゴミ箱に入る `tmp_kakeibo_テスト太郎` は一時ファイルなので、そのままでよい）
5. 了承を得て、テストの行（見出し行は残す）とExcel（フォルダは残す）を削除してもらう。

## 4. デプロイ（担当者の操作）

1. 「デプロイ」→「新しいデプロイ」→ 種類の歯車 →「**ウェブアプリ**」。
2. 次のユーザーとして実行：「**自分**」／アクセスできるユーザー：「**全員**」（「Googleアカウントを持つ全員」ではない）。
3. 「デプロイ」を押し、末尾が `/exec` のURLを控える。
4. **以後、GASを修正するときは**「デプロイを管理」→ 鉛筆 → バージョン「新バージョン」→「デプロイ」。「新しいデプロイ」を選ぶとURLが変わり、フォームから送信が届かなくなる。

## 5. GitHubのリポジトリ

1. P5のアカウントでログインしてもらい、リポジトリ（P6）を作ってもらう。
2. **公開設定は Public にする。** 無料プランでは、Privateのままでは GitHub Pages を使えない。
3. Claudeが書き込める環境なら、書き込み権限を付けてもらい、Claudeが保存（コミット）する。書き込めない環境では、担当者に「Add file」→「Create new file」でファイル名 `index.html` を作ってもらい、全文を貼り付けてもらう。

## 6. HTMLの用意と書き換え

**元データの取得**（どちらか）
- A：`https://raw.githubusercontent.com/shibuyahoumu/questionnaire/main/index.html` を取得する。
- B：取得できない環境では、担当者にこのURLを開いてもらい、ブラウザで「名前を付けて保存」したファイルを添付してもらう。

**元データは渋谷法務総合事務所での導入版なので、次の箇所を必ず書き換える。それ以外は変更しない。**

| # | 探す文字列 | 置き換え後 | 箇所数 |
|---|---|---|---|
| H1 | `const GOOGLE_SUBMIT_URL = 'https://script.google.com/macros/s/AKfycbyWMK1uW-eJDbgnJuK9bGExGUtl-yv8CWKJuOkFwIagwSTHnvtWfTIqWhBBuRZd3l3-/exec';` | 手順4の `/exec` URL | 1 |
| H2 | `── 以上、渋谷法務総合事務所 ──` | `── 以上、{P1} ──` | 1 |
| H3 | `司法書士`（P2が司法書士なら変更不要） | P2の表記 | 7（画面に出るのは4。残り3はコメント） |

- `GOOGLE_ENTRY_ID = 'data'` は変更しない（GAS側が `data` で受け取るため）。
- 置き換えたら、元のファイルとの差分が上の行だけであることを確認する。
- 住所欄の例「渋谷区〇〇町1-2-3」と、管轄判定用の市区町村リストに「渋谷区」が入っているが、事務所の識別情報ではないので残してよい。

## 7. GitHub Pagesで公開

1. リポジトリに `index.html` を保存する。
2. Settings → Pages → Branch を `main`、フォルダを `/(root)` にして Save。
3. 1〜3分待つ。直後は404が出ることがあるが、反映待ちなので少し待って再読み込みする。
4. 公開URL：`https://{P5}.github.io/{P6}/`

## 8. 動作テスト（すべて架空データ）

- **a. 依頼者用URLを作る**：公開URLをそのまま開く（{士業}記入欄が出る）→ 依頼者氏名「架空 花子」、借入先「テスト信販／R／2／4」→「依頼者用URLを生成する」→「📋 コピー」ボタンでコピーする（URLを手で選ぶと途中で切れる）。
- **b. 依頼者用URLを開く**：{士業}記入欄が**表示されない**こと、見出しが「架空 花子 様　質問シート」になっていることを確認する。
- **c. 全20セクションを入力して送信**：例）フリガナ「カクウ ハナコ」、生年月日「平成1年1月1日」、電話「000-0000-0000」、住所「東京都渋谷区架空町1-1-1」。選択肢は「なし」「いいえ」側、文章欄は「テスト」。「20/20 セクション完了」になったら送信する。
- **d. 届いたかどうかの確認**：**完了画面は、届いたかどうかに関係なく約5秒後に必ず出る。** 必ず次の3点で確かめる。
  1. 「受信一覧」に架空 花子の行がある
  2. 「架空 花子_日付_時刻」シートに回答が入っている
  3. P3に件名「【質問シート】架空 花子 様から回答が届きました」が届いている
- **e. スマホ幅**：スマホで開き、生年月日の行の右側が見切れていないことを確認する（2026-12-18 に修正済み）。
- **f. 印刷シート**：「🖨️ 手書き用シートを印刷」を押し、末尾が「── 以上、{P1} ──」であることを確認する。
- **g. 後片付け**：了承を得て、テストの行とシートを削除してもらう。

## 9. 最終チェック（結果を表にして報告する）

| 区分 | 確認項目 | 確認方法 |
|---|---|---|
| HTML | GOOGLE_SUBMIT_URL が手順4のURLと完全に一致 | 該当行を目で比べる |
| HTML | `script.google.com` を含む行が1か所だけ | 行数を数える |
| HTML | 元の事務所の名称・URLを含む行がない（P1が渋谷法務でない場合は「渋谷法務総合事務所」と `AKfycbyWMK1uW` も検索） | 検索する |
| HTML | 「以上、{P1}」の行がある | 検索する |
| HTML | GOOGLE_ENTRY_ID が `'data'` のまま | 該当行を見る |
| GAS | SHEET_ID・NOTIFY_EMAIL が導入先のもの | 1〜2行目を見る |
| GAS | ほかの事務所のID・メールアドレスが残っていない | 検索する |
| GAS | `doGet` 関数が存在しない | 検索する |
| GAS | デプロイ設定が「自分」／「全員」 | 担当者に画面で確認してもらう |

シェルが使える場合は、リポジトリの `tools/check.sh` でまとめて確認できる。
```
OLD_IDS='{元の事務所の名称・ID・メール・URLを | 区切りで}' tools/check.sh index.html {差し替え後のGASファイル} {ウェブアプリURL} {スプレッドシートID} {通知先メール}
```

---

## 10. 既知の問題（2026-12-18 点検。運用開始前に担当者と対応を決める）

司法書士事務所での運用を想定して点検した結果です。**「必須」の項目は未修正です。** 運用を始める前に、直すかどうかを担当者に判断してもらってください。

### 運用開始前に必須
1. **依頼者用URLの借入先名が、エスケープされずに画面へ入る（XSS）。** 細工したURLで、事務所のドメイン上に偽の画面を出せる。借入先名に `"` が入ると途中で切れる問題も同じ原因。→ 文字列を組み立てて画面に入れるのをやめ、textContent / value に代入する。
2. **セットアップ画面の「メモ（任意）」が依頼者の画面にそのまま表示され、URLにも平文で入る。** 依頼者用URLには氏名・借入先も平文で入る（LINEの履歴や閲覧履歴に残る）。→ メモは事務所内の所見に使わない。できれば氏名もURLから外す。
3. **届かなかった送信に誰も気づけない。** 通信エラーでも5秒後に「送信が完了しました」で上書きされる。GASの質問シート処理には try/catch がなく、通知メールは最後に送られる。→ GASはメールを先に送り、失敗したら件名「エラー」で通知する。画面はエラー表示を上書きしない。
4. **回答1件ごとに1000行×26列のシートが増える。** スプレッドシートのセル数の上限（1,000万セル）により、約380件で以後の回答が通知なしで失われる。→ 作ったシートを使う範囲だけに縮める、または年ごとにスプレッドシートを分ける。
5. **個人情報の利用目的と事務所の連絡先がフォームにない**（個人情報保護法21条2項）。→ フォームの冒頭に追記する。
6. **家計表の処理（type:'kakeibo'）は、入力フォームがないのに誰でも呼び出せる。** Driveへのファイル作成やメール送信を第三者にさせられる。→ 使い始めるまで、GASの22〜30行目（「家計表フォームかどうか判定」のブロック）を外して「新バージョン」で再デプロイする。
7. **2段階認証と共有範囲の限定を、運用開始の「前」に済ませる。**

### 早めに対応
- どこからでも件数無制限で送信を受け付ける（スパム。無料Gmailの送信上限は1日約100通）。
- 入力値がそのままセルに入る：`=` で始まる値は数式になり、ハイフンなしの電話番号は先頭の0が消える。受信日時に年が入っていない。
- 同じ氏名で同じ分に送信すると、既存のシートを上書きする。同時送信で受信一覧の行がぶつかることがある。
- 管轄裁判所の自動判定に誤りがある（例：町田市→実在しない「八王子支部」、川崎市→横浜地裁本庁、市原市→松戸支部）。→ 当面は「参考・要確認」として扱う。
- 入力途中のデータが保存されない（約350項目すべてが必須。画面を閉じると消える）。
- 銀行口座の欄に「口座なし」の選択肢がない。電話番号に「※必須」の表示がないのに、必須として扱われる。
- 家族の生年月日に初期値（1960-01-01）が入っていて、直さないとそのまま送られる。
- URLが途中で切れると、依頼者に{士業}記入欄が表示される。フォーム画面に事務所名と連絡先がない。

### 改善提案
- 番号の表記がそろっていない（未入力の警告と見出しの番号が1つずれる）。
- 訴訟の欄に、裁判所名・事件番号・請求額・次回期日を入力する欄がない（認定司法書士の140万円の範囲を判断できない）。
- 自由記述の中の【…】の行を、GASが見出しと誤認する。1セル5万字の上限がある。
- 文字が小さい（入力欄を16px以上にすると、iOSで入力時に画面が拡大されなくなる）。
- 管理者を2人にする。受信件数を毎日通知する。月1回バックアップを取る。検索エンジン対策として noindex を付ける。

---

## 11. 導入後に事務所が行うこと（完了報告に必ず書く）

- Googleアカウント・GitHubアカウントの**2段階認証**と、復旧用の連絡先の登録。
- スプレッドシートと「家計表」フォルダの**共有範囲**を、必要な事務所内の人だけにする（リンク共有は使わない）。GASを編集できるのは、スプレッドシートの編集者全員＝回答も見られる人なので、事務所の外に共有しない。
- **保守の担当**を決める（フォームの修正、GASの再デプロイ、アカウントの管理、障害の確認）。
- フォームを編集すると、保存から数分で公開フォームに反映される。GitHubの編集者は Settings → Collaborators で管理する。

## 12. 完了時の報告（このとおり一覧にする）

- スプレッドシートのURL
- ウェブアプリのURL（`/exec`）
- 公開フォームのURL
- 最終チェックの結果（手順9の表）
- 未解決の点（手順10のうち未対応のもの）
- 事務所が行うこと（手順11）

---

## 付録A：GASコード全文（1〜2行目だけ差し替える）

```javascript
const SHEET_ID = 'ここにスプレッドシートIDを貼り付ける';
const NOTIFY_EMAIL = 'ここに通知先メールアドレスを貼り付ける';

function doPost(e) {
  // フォームからのデータ取得（複数パターンに対応）
  let rawData = '';
  try {
    if (e.postData && e.postData.contents) {
      const body = e.postData.contents;
      if (body.startsWith('data=')) {
        rawData = decodeURIComponent(body.slice(5));
      } else {
        rawData = body;
      }
    } else if (e.parameter && e.parameter.data) {
      rawData = e.parameter.data;
    }
  } catch(parseErr) {
    rawData = '';
  }

  // ── 家計表フォームかどうか判定 ──────────────────────────────────────
  try {
    const parsed = JSON.parse(rawData);
    if (parsed.type === 'kakeibo') {
      return handleKakeibo(parsed);
    }
  } catch(err) {
    // JSON以外（質問シート）はそのまま続行
  }

  // ── 質問シートの処理（既存） ─────────────────────────────────────────
  const data = rawData;
  const ss = SpreadsheetApp.openById(SHEET_ID);

  // 1. 依頼者名を回答データから抽出
  let clientName = '不明';
  const nameMatch = data.match(/依頼者氏名　：(.+)/);
  if (nameMatch) clientName = nameMatch[1].trim();

  // 2. 受信日時
  const now = new Date();
  const dateStr = Utilities.formatDate(now, 'Asia/Tokyo', 'MM/dd HH:mm');
  const sheetDateStr = Utilities.formatDate(now, 'Asia/Tokyo', 'yyyyMMdd_HHmm');

  // 3. 受信一覧シートに索引行を追加
  let indexSheet = ss.getSheetByName('受信一覧');
  if (!indexSheet) {
    indexSheet = ss.insertSheet('受信一覧', 0);
    indexSheet.getRange(1, 1, 1, 3).setValues([['受信日時', '氏名', 'シート名']]);
    indexSheet.getRange(1, 1, 1, 3)
      .setBackground('#1a2744')
      .setFontColor('#ffffff')
      .setFontWeight('bold');
    indexSheet.setColumnWidth(1, 140);
    indexSheet.setColumnWidth(2, 120);
    indexSheet.setColumnWidth(3, 180);
  }
  const sheetName = clientName + '_' + sheetDateStr;
  const lastRow = Math.max(indexSheet.getLastRow(), 1);
  indexSheet.getRange(lastRow + 1, 1, 1, 3).setValues([[dateStr, clientName, sheetName]]);

  // 4. 回答者専用シートを作成
  let clientSheet = ss.getSheetByName(sheetName);
  if (!clientSheet) {
    clientSheet = ss.insertSheet(sheetName);
  }

  // 5. ヘッダー行
  clientSheet.getRange(1, 1, 1, 2).setValues([['項目', '回答内容']]);
  clientSheet.getRange(1, 1, 1, 2)
    .setBackground('#1a2744')
    .setFontColor('#ffffff')
    .setFontWeight('bold');
  clientSheet.setColumnWidth(1, 200);
  clientSheet.setColumnWidth(2, 500);

  // 6. 回答データを行ごとに整形して書き込み
  const lines = data.split('\n');
  const rowData = [];
  let currentSection = '';
  let buffer = [];

  function flush() {
    if (currentSection && buffer.length > 0) {
      rowData.push([currentSection, buffer.join('\n').trim()]);
    }
  }

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('━') || trimmed === '【質問シート回答内容】') continue;

    if (trimmed.match(/^【/) && trimmed.match(/】$/)) {
      flush();
      currentSection = trimmed.replace(/【|】/g, '');
      buffer = [];
    } else if (trimmed.match(/^(依頼者氏名|フリガナ|生年月日|電話番号|住所|管轄裁判所|送信日時)　*：/)) {
      flush();
      currentSection = '';
      buffer = [];
      const colonIdx = trimmed.indexOf('：');
      rowData.push([trimmed.substring(0, colonIdx).trim(), trimmed.substring(colonIdx + 1).trim()]);
    } else {
      buffer.push(trimmed);
    }
  }
  flush();

  if (rowData.length > 0) {
    clientSheet.getRange(2, 1, rowData.length, 2).setValues(rowData);
    clientSheet.getRange(2, 2, rowData.length, 1).setWrap(true);

    for (let i = 0; i < rowData.length; i++) {
      const key = rowData[i][0];
      if (key.match(/^[①-⑨]/) || key.match(/^⑩/)) {
        clientSheet.getRange(i + 2, 1, 1, 2)
          .setBackground('#d9e1f2')
          .setFontWeight('bold');
      }
    }
  }

  // 受信一覧の次の位置にシートを移動
  ss.setActiveSheet(clientSheet);
  ss.moveActiveSheet(2);

  // 7. メール通知
  GmailApp.sendEmail(
    NOTIFY_EMAIL,
    '【質問シート】' + clientName + ' 様から回答が届きました',
    '依頼者：' + clientName + ' 様\n送信日時：' + now.toLocaleString('ja-JP') + '\n\n' + data
  );

  return ContentService.createTextOutput('OK');
}

// ── 家計表の処理（GAS側でExcel生成） ─────────────────────────────────
function handleKakeibo(data) {
  try {
    const now = new Date();
    const dateLabel = Utilities.formatDate(now, 'Asia/Tokyo', 'yyyy-MM-dd HH:mm');
    const fileName = '家計表_' + data.clientName + '_' + Utilities.formatDate(now, 'Asia/Tokyo', 'yyyyMMdd_HHmm') + '.xlsx';

    // ── 1. 受信一覧シートに記録 ──────────────────────────────────────
    const ss = SpreadsheetApp.openById(SHEET_ID);
    let indexSheet = ss.getSheetByName('家計表受信一覧');
    if (!indexSheet) {
      indexSheet = ss.insertSheet('家計表受信一覧');
      indexSheet.getRange(1, 1, 1, 6).setValues([['受信日時', '氏名', 'ファイル名', '収入合計(1ヶ月目)', '収入合計(2ヶ月目)', '次月繰越(2ヶ月目)']]);
      indexSheet.getRange(1, 1, 1, 6)
        .setBackground('#1a2744')
        .setFontColor('#ffffff')
        .setFontWeight('bold');
      [140, 120, 220, 150, 150, 150].forEach(function(w, i) {
        indexSheet.setColumnWidth(i + 1, w);
      });
    }
    const summary = data.summary || [];
    const lastRow = Math.max(indexSheet.getLastRow(), 1);
    indexSheet.getRange(lastRow + 1, 1, 1, 6).setValues([[
      dateLabel,
      data.clientName,
      fileName,
      summary[0] ? summary[0].incomeSum : 0,
      summary[1] ? summary[1].incomeSum : 0,
      summary[1] ? summary[1].carryNext : 0,
    ]]);

    // ── 2. GASでSpreadsheet→Excel変換してDriveに保存 ─────────────────
    // 一時スプレッドシートを作成
    const tmpSS = SpreadsheetApp.create('tmp_kakeibo_' + data.clientName);
    const tmpSSId = tmpSS.getId();

    // 月ごとのシートを作成
    const months = data.months || [];
    months.forEach(function(month, idx) {
      const sheetName = month.label || ((idx + 1) + 'ヶ月目');
      const sh = idx === 0 ? tmpSS.getActiveSheet() : tmpSS.insertSheet();
      sh.setName(sheetName);
      buildKakeiboSheet(sh, month, data.clientName);
    });

    // サマリーシートを追加
    const sumSh = tmpSS.insertSheet();
    sumSh.setName('サマリー');
    buildSummarySheet(sumSh, data);

    // ExcelとしてエクスポートしてDriveへ保存
    SpreadsheetApp.flush();
    const xlsxUrl = 'https://docs.google.com/spreadsheets/d/' + tmpSSId + '/export?format=xlsx';
    const options = {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      muteHttpExceptions: true,
    };
    const response = UrlFetchApp.fetch(xlsxUrl, options);
    const blob = response.getBlob().setName(fileName);

    // 家計表フォルダに保存
    let folder;
    const folders = DriveApp.getFoldersByName('家計表');
    folder = folders.hasNext() ? folders.next() : DriveApp.createFolder('家計表');
    folder.createFile(blob);

    // 一時スプレッドシートを削除
    DriveApp.getFileById(tmpSSId).setTrashed(true);

    // ── 3. メール通知 ────────────────────────────────────────────────
    const summaryText = summary.map(function(m) {
      return '【' + m.label + '】\n'
        + '  収入合計：' + (m.incomeSum || 0).toLocaleString() + '円\n'
        + '  支出合計：' + (m.expenseSum || 0).toLocaleString() + '円\n'
        + '  次月繰越：' + (m.carryNext || 0).toLocaleString() + '円';
    }).join('\n\n');

    GmailApp.sendEmail(
      NOTIFY_EMAIL,
      '【家計表】' + data.clientName + ' 様より送信されました',
      '家計表フォームが送信されました。\n\n'
        + '依頼者：' + data.clientName + '\n'
        + '送信日時：' + dateLabel + '\n\n'
        + summaryText + '\n\n'
        + 'ExcelファイルはGoogleドライブの「家計表」フォルダに保存されました。'
    );

    return ContentService.createTextOutput('ok');

  } catch(err) {
    GmailApp.sendEmail(
      NOTIFY_EMAIL,
      '【家計表エラー】処理中にエラーが発生しました',
      err.toString() + '\n\n' + err.stack
    );
    return ContentService.createTextOutput('error: ' + err.toString());
  }
}

// ── 家計表シートの構築 ────────────────────────────────────────────────
function buildKakeiboSheet(sh, month, clientName) {
  const navy = '#1a2744';
  const white = '#ffffff';
  const incomeGreen = '#1a7a4a';
  const expenseOrange = '#b35400';
  const totalBg = '#dce3f5';
  const carryBg = '#e8edf8';
  const nextBg = '#ffefc0';

  // タイトル行
  sh.getRange(1, 1, 1, 4).merge().setValue(month.label + '　家計全体の状況').setFontSize(13).setFontWeight('bold').setBackground(navy).setFontColor(white);
  sh.getRange(2, 1).setValue('依頼者：' + clientName);
  sh.getRange(2, 3).setValue('対象期間：' + (month.periodStart || '') + ' ～ ' + (month.periodEnd || ''));

  // ヘッダー行
  sh.getRange(4, 1).setValue('費　目').setBackground(incomeGreen).setFontColor(white).setFontWeight('bold').setHorizontalAlignment('center');
  sh.getRange(4, 2).setValue('金額（円）').setBackground(incomeGreen).setFontColor(white).setFontWeight('bold').setHorizontalAlignment('center');
  sh.getRange(4, 3).setValue('費　目').setBackground(expenseOrange).setFontColor(white).setFontWeight('bold').setHorizontalAlignment('center');
  sh.getRange(4, 4).setValue('金額（円）').setBackground(expenseOrange).setFontColor(white).setFontWeight('bold').setHorizontalAlignment('center');

  const incomeItems = [
    ['給与（申立人）', 'income_salary_self'],
    ['賞与（申立人）', 'income_bonus_self'],
    ['給与（配偶者）', 'income_salary_spouse'],
    ['賞与（配偶者）', 'income_bonus_spouse'],
    ['自営収入（申立人）', 'income_self_employ_self'],
    ['自営収入（配偶者）', 'income_self_employ_spouse'],
    ['自営収入（その他）', 'income_self_employ_other'],
    ['給与（その他）', 'income_salary_other'],
    ['年金（申立人）', 'income_pension_self'],
    ['年金（配偶者）', 'income_pension_spouse'],
    ['年金（その他①）', 'income_pension_other1'],
    ['年金（その他②）', 'income_pension_other2'],
    ['生活保護', 'income_welfare'],
    ['児童手当', 'income_child_allowance'],
    ['他からの援助', 'income_support'],
    ['借入金', 'income_borrowing'],
    ['その他①', 'income_other'],
    ['その他②', 'income_other2'],
    ['その他③', 'income_other3'],
  ];

  const expenseItems = [
    ['家賃（管理費を含む）', 'exp_rent'],
    ['管理費・修繕積立金', 'exp_mgmt_fee'],
    ['住宅ローン', 'exp_housing_loan'],
    ['地代', 'exp_land_rent'],
    ['食費', 'exp_food'],
    ['電気代', 'exp_electric'],
    ['ガス代', 'exp_gas'],
    ['水道代', 'exp_water'],
    ['日用品', 'exp_daily'],
    ['電話代', 'exp_phone'],
    ['新聞代・書籍代', 'exp_newspaper'],
    ['保険料①', 'exp_insurance1'],
    ['保険料②', 'exp_insurance2'],
    ['駐車場代', 'exp_parking'],
    ['ガソリン代', 'exp_gas_car'],
    ['医療費', 'exp_medical'],
    ['教育費', 'exp_education'],
    ['交通費', 'exp_transport'],
    ['被服費', 'exp_clothing'],
    ['交際費', 'exp_social'],
    ['娯楽費', 'exp_entertainment'],
    ['受信料（NHK等）', 'exp_license_fee'],
    ['返済（対業者）', 'exp_repay_creditor'],
    ['返済（対親戚・知人）', 'exp_repay_personal'],
    ['その他①', 'exp_other1'],
    ['その他②', 'exp_other2'],
    ['その他③', 'exp_other3'],
  ];

  const incomeData = month.incomeItems || {};
  const expenseData = month.expenseItems || {};
  const maxLen = Math.max(incomeItems.length, expenseItems.length);

  for (let i = 0; i < maxLen; i++) {
    const row = i + 5;
    const inc = incomeItems[i];
    const exp = expenseItems[i];

    if (inc) {
      const item = incomeData[inc[1]] || {};
      let label = inc[0];
      if (item.note) label += '\n（' + item.note + '）';
      sh.getRange(row, 1).setValue(label).setWrap(true);
      sh.getRange(row, 2).setValue(item.amount || 0).setNumberFormat('#,##0').setHorizontalAlignment('right');
    }
    if (exp) {
      const item = expenseData[exp[1]] || {};
      let label = exp[0];
      if (item.note) label += '\n（' + item.note + '）';
      sh.getRange(row, 3).setValue(label).setWrap(true);
      sh.getRange(row, 4).setValue(item.amount || 0).setNumberFormat('#,##0').setHorizontalAlignment('right');
    }
  }

  // 前月繰越・合計・次月繰越行
  const totalRow = maxLen + 5;
  sh.getRange(totalRow, 1).setValue('前月繰越金').setBackground(carryBg).setFontWeight('bold');
  sh.getRange(totalRow, 2).setValue(month.carryPrev || 0).setNumberFormat('#,##0').setBackground(carryBg).setFontWeight('bold').setHorizontalAlignment('right');
  sh.getRange(totalRow, 3).setValue('次月繰越金').setBackground(nextBg).setFontWeight('bold');
  sh.getRange(totalRow, 4).setValue(month.carryNext || 0).setNumberFormat('#,##0').setBackground(nextBg).setFontWeight('bold').setHorizontalAlignment('right');

  sh.getRange(totalRow + 1, 1).setValue('収入合計').setBackground(totalBg).setFontWeight('bold');
  sh.getRange(totalRow + 1, 2).setValue(month.incomeSum || 0).setNumberFormat('#,##0').setBackground(totalBg).setFontWeight('bold').setHorizontalAlignment('right');
  sh.getRange(totalRow + 1, 3).setValue('支出合計').setBackground(totalBg).setFontWeight('bold');
  sh.getRange(totalRow + 1, 4).setValue(month.expenseSum || 0).setNumberFormat('#,##0').setBackground(totalBg).setFontWeight('bold').setHorizontalAlignment('right');

  // 列幅調整
  sh.setColumnWidth(1, 180);
  sh.setColumnWidth(2, 120);
  sh.setColumnWidth(3, 180);
  sh.setColumnWidth(4, 120);
}

// ── サマリーシートの構築 ──────────────────────────────────────────────
function buildSummarySheet(sh, data) {
  const navy = '#1a2744';
  const white = '#ffffff';
  const summary = data.summary || [];

  sh.getRange(1, 1, 1, summary.length + 1).merge().setValue('家計収支　サマリー')
    .setFontSize(13).setFontWeight('bold').setBackground(navy).setFontColor(white);
  sh.getRange(2, 1).setValue('依頼者：' + data.clientName);

  const headers = ['項目'].concat(summary.map(function(m) { return m.label; }));
  sh.getRange(4, 1, 1, headers.length).setValues([headers])
    .setBackground(navy).setFontColor(white).setFontWeight('bold');

  const rows = [
    ['前月繰越金'].concat(summary.map(function(m) { return m.carryPrev || 0; })),
    ['収入合計（前月繰越含む）'].concat(summary.map(function(m) { return m.incomeSum || 0; })),
    ['支出合計（次月繰越含む）'].concat(summary.map(function(m) { return m.expenseSum || 0; })),
    ['次月繰越金'].concat(summary.map(function(m) { return m.carryNext || 0; })),
  ];
  sh.getRange(5, 1, rows.length, headers.length).setValues(rows);
  sh.getRange(5, 2, rows.length, summary.length).setNumberFormat('#,##0');

  sh.setColumnWidth(1, 220);
  summary.forEach(function(_, i) { sh.setColumnWidth(i + 2, 160); });
}

// ── 診断用テスト関数 ─────────────────────────────────────────────────────────
function testKakeibo() {
  const testData = {
    type: 'kakeibo',
    clientName: 'テスト太郎',
    submittedAt: new Date().toLocaleString('ja-JP'),
    summary: [
      { label: '2026年2月分', carryPrev: 38000, incomeSum: 578000, expenseSum: 578000, carryNext: 228400 },
      { label: '2026年3月分', carryPrev: 228400, incomeSum: 888400, expenseSum: 888400, carryNext: 442000 }
    ],
    months: [
      {
        label: '2026年2月分',
        periodStart: '2026-02-01', periodEnd: '2026-02-28',
        carryPrev: 38000, incomeSum: 578000, expenseSum: 578000, carryNext: 228400,
        incomeItems: {
          income_salary_self: { amount: 285000 },
          income_salary_spouse: { amount: 142000 },
          income_pension_self: { amount: 68000 },
          income_child_allowance: { amount: 15000 },
          income_support: { amount: 30000, note: '山田一郎（父）' }
        },
        expenseItems: {
          exp_rent: { amount: 72000 },
          exp_food: { amount: 48000 },
          exp_electric: { amount: 7200 },
          exp_gas: { amount: 4100 },
          exp_water: { amount: 3400 },
          exp_daily: { amount: 14000 },
          exp_phone: { amount: 12500 },
          exp_insurance1: { amount: 18500, note: '山田花子' },
          exp_repay_creditor: { amount: 45000 },
          exp_repay_personal: { amount: 20000 }
        }
      }
    ]
  };
  const result = handleKakeibo(testData);
  Logger.log(result.getContent());
}
```
