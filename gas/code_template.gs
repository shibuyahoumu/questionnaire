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
