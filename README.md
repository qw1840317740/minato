# Minato ｜ 海外営業のための見込み客選定・提案管理

日本の中小企業が、海外の候補企業を絞り込み、根拠を確認してから英文提案を承認するためのデモです。担当者に渡せる **営業シート PDF** と **承認済み CSV** まで作成できます。

**[デモを試す（ログイン不要）](https://minato-porcelain.grittyhero4096.chatgpt.site)**　·　[オフライン版 ZIP](https://github.com/qw1840317740/minato/raw/refs/heads/main/docs/Minato-demo.zip)　·　[営業シート PDF](docs/handoff.pdf)　·　[CSV 出力例](docs/approved.csv)　·　[中文说明](docs/zh.md)

> **English** · Minato helps small Japanese makers shortlist overseas buyers, check the evidence behind each match and approve an English proposal before handing it to sales. One Rust core runs both as an Axum + SQLite server and as an offline WebAssembly app. [Try the demo, no sign-in](https://minato-porcelain.grittyhero4096.chatgpt.site) · [18 Rust tests](tests/flow.rs)

ブラウザでそのまま試せます。操作内容はお使いのブラウザに保存されます。オフラインで使う場合は ZIP を展開し、`Minato.html` を Chrome または Edge で開いてください。インストール、ログイン、API キーは不要です。企業と商材はデモ用で、メールは送信されません。

<picture>
  <source media="(prefers-reduced-motion: no-preference)" srcset="docs/opening.webp">
  <img src="docs/home.png" alt="Minato · 有田焼の絵皿に市場マップと折り鶴が現れるオープニング">
</picture>

絵皿の中の地図をドラッグし、「アメリカ」を選んでみてください。サンフランシスコの現地時刻とドル円の推移を確認し、円建ての見積額をドルに換算できます。「アメリカの企業を見る」で、その市場の候補企業に移ります。

<details>
<summary>市場情報、スマートフォン表示、為替データの出典</summary>

<img src="docs/exchange.png" width="415" alt="ドル円の推移と見積額の試算"> <img src="docs/atlas-mobile.png" width="280" alt="スマートフォンの市場マップ">

- 地図には [Natural Earth](https://www.naturalearthdata.com/) の陸地データを[点列に変換](scripts/land.py)して使用しています。航路は産地と各市場の代表都市を結ぶイメージです。実際の輸送経路や企業の所在地は示していません。絵皿の下のボタンで、地図の回転、初期位置への復帰、アニメーションの停止ができます。右端の矢印でオープニングを再生できます。
- 為替は [Frankfurter 経由の欧州中央銀行（ECB）参考レート](https://frankfurter.dev/providers/ecb) です。[同梱データ](web/rates.js)から直近 30 公表日分を表示します。グラフをなぞると過去の値を確認できます。試算には表示期間の最終日のレートを用い、手数料・税・送料は含めません。
- 「最新を取得」を押したときだけ、ブラウザから Frankfurter に円を基準に固定の 8 通貨分のレートをリクエストします。企業情報や入力金額は送りません。取得結果はページを開いている間だけ使用します。更新に失敗した場合は以前のデータを保持します。

</details>

全社を比較するには「企業リストを見る」を押します。

![候補企業リストと選定根拠の詳細](docs/workspace.png)

企業リストで「高適合」を押すと、80 点以上で提案可能な企業に絞れます。「国・地域」を選ぶと、対象市場をさらに絞り込めます。キーボードの `/` で検索、企業を選択して `↑` `↓` で前後の企業に移動できます。

<details>
<summary>八女抹茶の候補企業、案件ボード、スマートフォンの画面を見る</summary>

「商材を切り替える」で八女抹茶を選ぶと、同じ企業リストを抹茶の仕入れに関する記述で再評価します。

![八女抹茶に切り替えたときの候補企業と仕入れの根拠](docs/yame.png)

![未対応・下書き・承認済み・保留と要確認を分けた案件ボード](docs/board.png)

スマートフォンでは企業名をタップすると詳細が開きます。左右の矢印で企業を切り替え、「企業リスト」で元の位置に戻れます。

<img src="docs/mobile.png" width="310" alt="スマートフォンの企業リスト"> <img src="docs/refusal.png" width="310" alt="連絡を断っている企業と判定根拠">

</details>

## 90 秒で試す

1. **根拠を読む**　市場マップの「注目の企業」から Atlas Table Co. を選び、「スコア内訳」と「原文を確認」を開きます。商品、販路、仕入れ意欲のどこに接点があるかを確認できます。
2. **連絡しない理由も確認する**　Halcyon Goods は 80 点以上ですが、営業を断る記載があるため下書き作成は無効です。
3. **提案を検証する**　Atlas に戻って「英文メールを作成」。本文に `We ship within three days.` を追記して保存すると、裏付けのない納期の記載を検出し承認を止めます。その文を削除し、保存・確認してから承認します。
4. **次の担当者に渡す**　「活動記録」に連絡日とメモを保存します。「承認済み」で CSV を出力するか、個別の「営業シートを印刷 / PDF」から PDF 保存を選択します。
5. **商材を替える**　画面上部から「八女抹茶」を選びます。同じ企業リストの優先順位が変わります。有田焼の文面や承認は引き継ぎません。

[取込用 CSV](data/example.csv) では 3 行中 2 社が追加され、重複 1 件は除外されます。MT アイコンから初期状態に戻せます。

<details>
<summary>例外ケースを試す　｜　連絡辞退・誤判定・承認の取り消し</summary>

| 入力・操作 | 期待する結果 |
| --- | --- |
| Halcyon Goods を検索 | 適合度は 82 点。営業辞退の原文を提示し、英文作成を停止 |
| 八女抹茶で `Our team stocks tea bowls. We import tea from Japan.` を登録 | 茶器の説明を除外し、2 文目の `tea` を強調 |
| 有田焼で `We do not import Japanese porcelain.` を登録 | 取扱いに否定的な記載を検出し、英文作成を停止 |
| 承認した案件を別タブで保留にし、元のタブから印刷 | 再読み込みを促し、古い営業シートの印刷を中止 |

[判定・承認のテスト](tests/flow.rs) · [タブ間の競合・入力保護・モバイル表示のテスト](scripts/edge_cases.py)

</details>

## 判断をどう支援するか

| 処理 | 実装と制約 |
| --- | --- |
| 企業選定 | 英語の企業紹介を入力。最大 150 社。商品 30、販路 25、日本商材・輸入の記載 15、連絡先 10、仕入れ意欲 20 の合計。成約確率ではありません。 |
| ローカル推定 | [28 件の架空の例文](data/train.tsv)で学習するナイーブベイズ分類器。語の有無とラプラス平滑化を使い、対数オッズを 0〜20 点に圧縮。小規模なデモで、実顧客データでの精度は未評価です。 |
| 英文作成 | 通常は原文中の語句、商品、販路、提案目的を基にテンプレートを選びます。サーバー版では任意で OpenAI API による英文作成を利用できます。 |
| 承認 | 宛先・商品との接点・営業辞退の記載を確認します。価格、納期、認証などの特定表現を検出すると承認を止めます。文面変更で承認を取り消します。ルールで拾えない表現や誤認があるため、人による原文確認が必要です。 |
| 引き継ぎ | CSV は現在の商材の承認済み提案を全件出力します。営業シートには宛先・出典・提案理由・本文・次回連絡日・メモをまとめます。 |

<details>
<summary>英文作成画面を見る</summary>

![下書きの確認と承認](docs/mail.png)
</details>

## Rust で動かす

Rust 1.90 以降と C コンパイラを使用します。SQLite は組み込みです。

```sh
git clone https://github.com/qw1840317740/minato.git
cd minato
cargo run --locked
```

[http://127.0.0.1:3000](http://127.0.0.1:3000) を開きます。

- [判定モデル](src/analysis.rs) と [業務ロジック](src/lib.rs) を Axum サーバーと [WebAssembly 版](src/wasm.rs) で共有します。画面は HTML、CSS、JavaScript です。
- [サーバー](src/main.rs) は `GET /api/workspace` で匿名セッションを作り、`POST /api/action` で状態を変更します。HttpOnly Cookie でワークスペースを分け、SQLite の更新時にリビジョンを照合します。同時更新には HTTP 409 を返します。
- サーバーのデータは既定で `minato.sqlite` に保存します。`MINATO_DB` と `MINATO_ADDR` で保存先と待受先を指定できます。オフライン版はブラウザ内に保存し、操作時に最新のリビジョンを確認します。Web Locks API が使える環境では書き込みを直列化します。ファイルを移動した場合やブラウザ設定によっては保存内容が引き継がれません。

### 市場マップの実装

[絵皿の地図](web/atlas.js)では、経緯度から計算した陸地と大圏航路を球面に投影します。陸地は視点やサイズを変えたときだけ描き直し、航路と光点を別の Canvas に描画します。企業数と順位は Rust 側で作成したワークスペースから取得します。

[折り鶴のアニメーション](web/flight.js)は紙の折り目を軸に翼を動かし、三次元座標を画面上に投影しています。絵皿の奥を飛ぶときは、隠れる部分をクリッピングします。アニメーション中も市場を選べます。端末の「視差効果を減らす」設定を尊重します。

[為替データの取得と換算](web/markets.js)には [Frankfurter v2](https://frankfurter.dev/) を使っています。円を基準に全通貨がそろった日を抽出し、日付、重複、数値の範囲を確認します。通貨ペアの表示には逆数を使い、試算は表示用に丸める前のレートで行います。

### 任意のクラウド生成

サーバー起動時に環境変数 `MINATO_OPENAI_KEY` を設定すると、英文メール欄の「AI 生成」が有効になります。モデルは `MINATO_MODEL` で変更できます。既定は `gpt-4.1-mini` です。確認操作後に企業名・業種・抜粋・商品・目的を OpenAI に送ります。利用料が発生する場合があります。失敗しても既存の下書きは残ります。

**公開デモの範囲**　サンプルと手入力・CSV が対象です。外部の企業検索、実在確認、自動送信、組織アカウント、課金は含みません。キー付きサーバーはローカルでのみ使用してください。実運用には認証、権限管理、利用量制限、監査、データ保護の設計が必要です。個人情報や秘密情報は入力しないでください。

### 検証と再ビルド

```sh
cargo test --locked
cargo clippy --all-targets -- -D warnings
rustup target add wasm32-unknown-unknown
cargo build --locked --release --lib --target wasm32-unknown-unknown
python3 scripts/bundle.py
cargo build --locked
# Python Playwright と Chromium がある環境で実行
CHROMIUM=/usr/bin/chromium python3 scripts/smoke.py
```

[18 件の Rust テスト](tests/flow.rs)で、連絡辞退、誤った入力、重複、再承認、CSV の数式対策などを確認します。[ブラウザテスト](scripts/smoke.py)はサーバーとオフラインの両方で同じ操作を実行します。[為替のテスト](scripts/atlas_checks.py)では正常・異常な応答をブラウザ側で再現し、外部 API は呼びません。再ビルド時は `Minato.html` と `docs/Minato-demo.zip` を生成します。

開発に AI コーディング支援を利用しています。有田焼と八女抹茶の挿絵と、地図の背景となる絵皿の画像は、本デモ用に画像生成 AI で制作しました。
