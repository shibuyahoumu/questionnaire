#!/usr/bin/env bash
# 最終チェック（手順9）
# 使い方: tools/check.sh <index.html> <GASコードファイル> <ウェブアプリURL> <スプレッドシートID> <通知先メール>
# 元の事務所の識別情報（名称・ID・メール・URL）は、このファイルに書かず
# 実行時の環境変数 OLD_IDS（拡張正規表現、| 区切り）で渡す。未指定ならエラーで止まる。
: "${OLD_IDS:?OLD_IDS を指定してください}"
set -u
HTML="$1"; GAS="$2"; URL="$3"; SID="$4"; MAIL="$5"
ok(){ printf '| %s | OK |\n' "$1"; }
ng(){ printf '| %s | **NG** %s |\n' "$1" "${2:-}"; }
echo '| 項目 | 結果 |'; echo '|---|---|'

v=$(grep -o "const GOOGLE_SUBMIT_URL *= *'[^']*'" "$HTML" | sed "s/.*= *'\(.*\)'/\1/")
[ "$v" = "$URL" ] && ok "HTML: GOOGLE_SUBMIT_URL が手順5のURLと一致" || ng "HTML: GOOGLE_SUBMIT_URL が手順5のURLと一致" "($v)"
n=$(grep -c 'script.google.com' "$HTML"); [ "$n" = 1 ] && ok "HTML: script.google.com を含む行が1か所" || ng "HTML: script.google.com を含む行が1か所" "($n行)"
n=$(grep -c -i -E "$OLD_IDS" "$HTML"); [ "$n" = 0 ] && ok "HTML: 元の事務所名・識別情報を含む行なし" || ng "HTML: 元の事務所名・識別情報を含む行なし" "($n行)"
grep -q '以上、渋谷法務総合事務所' "$HTML" && ok "HTML: 「以上、渋谷法務総合事務所」の行あり" || ng "HTML: 「以上、渋谷法務総合事務所」の行あり"
grep -q "const GOOGLE_ENTRY_ID *= *'data'" "$HTML" && ok "HTML: GOOGLE_ENTRY_ID が 'data'" || ng "HTML: GOOGLE_ENTRY_ID が 'data'"
grep -q 'ここに導入先' "$HTML" && ng "HTML: 仮置き文字列が残っていない" || ok "HTML: 仮置き文字列が残っていない"

l1=$(sed -n 1p "$GAS"); l2=$(sed -n 2p "$GAS")
[ "$l1" = "const SHEET_ID = '$SID';" ] && ok "GAS: SHEET_ID が渋谷法務のもの" || ng "GAS: SHEET_ID が渋谷法務のもの"
[ "$l2" = "const NOTIFY_EMAIL = '$MAIL';" ] && ok "GAS: NOTIFY_EMAIL が渋谷法務のもの" || ng "GAS: NOTIFY_EMAIL が渋谷法務のもの"
bad=0
grep -q -i -E "$OLD_IDS" "$GAS" && bad=1
[ $bad = 0 ] && ok "GAS: 元の事務所のID・メール・URLが残っていない" || ng "GAS: 元の事務所のID・メール・URLが残っていない"
grep -q 'function doGet' "$GAS" && ng "GAS: doGet 関数が存在しない" || ok "GAS: doGet 関数が存在しない"
echo '| GAS: デプロイ設定（実行ユーザー「自分」／アクセス「全員」） | 画面で目視確認 |'
