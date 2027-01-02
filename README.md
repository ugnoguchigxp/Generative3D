# Generative3D

Generative3D では、JSON と three.js で映像を作れます。[chat](#chat) では、質問に合わせて模型を動かし、条件を変えて結果を比べられます。マグカップのような小物から、街並みや太陽系まで、同じ部品をシアターや解説、[Eumenes](https://github.com/ugnoguchigxp/eumenes) の会話背景に使えます。

[初回準備](studio/README.md#始め方)を済ませて `bun run dev` を実行すると、[ホーム](http://localhost:4413/)からシアター、[chat](http://localhost:4413/generative3d)、[3Dシミュレーション](http://localhost:4413/simulations)、背景プレビュー、著名人プロフィール、[部品図鑑](http://localhost:4413/parts)を開けます。

<table>
  <tr>
    <th width="25%"><a href="#エピソード制作">エピソード制作</a></th>
    <th width="25%"><a href="#モデルと部品">モデルと部品</a></th>
    <th width="25%"><a href="#chat">chat</a></th>
    <th width="25%"><a href="#eumenes-の背景">Eumenes の背景</a></th>
  </tr>
  <tr>
    <td><a href="works/hayabusa/"><img src="docs/images/film-hayabusa.webp" alt="小惑星探査機はやぶさの帰り道"></a></td>
    <td><a href="examples/film/cup/main.json"><img src="docs/images/model-mug.webp" alt="コーヒーを入れた白いマグカップ"></a></td>
    <td><a href="docs/explain.md"><img src="docs/images/explain-gears.webp" alt="かみ合う12枚と24枚の歯車"></a></td>
    <td><a href="docs/gallery.md"><img src="docs/images/walk-garden-pond.webp" alt="池と石橋のある日本庭園"></a></td>
  </tr>
</table>

## 最初の1枚を描く

[package.json](package.json) の `packageManager` に指定した Bun を使い、リポジトリのルートで実行します。描画には Playwright の Chromium が必要です。

```sh
bun install --frozen-lockfile
bun x playwright install chromium
bun run film frame examples/film/cup/main.json --at 1.5
```

[3秒の見本](examples/film/cup/main.json)の中央、1.5秒の絵が WebP になります。ターミナルに出た `verification-reports/film/cup/…` の画像を開いてください。`--at 0` に変えると、カメラが近づく前の絵と比べられます。サーバーや API キーは不要です。

## エピソード制作

新作の原本は `works/<作品名>/main.json` と隣の JSON・素材です。台本、カメラ、照明、動き、音のタイミングを分けて書き、指定した秒の絵を並べてカットのつながりを確かめます。

```sh
bun run film guide film-start
bun run film contact works/hayabusa/main.json --at 28,36,55
```

[「壊れた二つで、地球に帰れ」](works/hayabusa/)では、地球の軌道、探査機、エンジンの順に見られます。[台本](works/hayabusa/script.json)と[場面を組み立てる JSON](works/hayabusa/main.json)を見比べてみてください。

[収録と音合わせ](docs/film-json.md#声と音)の後、`bun run film page works/<作品名>/main.json` を実行します。表示されたリンクを開くと、共通プレーヤーで音付きの作品を再生できます。MP4 は再生画面の「動画出力」から保存できます。

[作品の書き方](docs/film-json.md) · [制作と試写](docs/film.md) · [配役と声](docs/voices.md) · [作例集](examples/film/) · [制作の決まり](docs/rules/episodes.md)

## モデルと部品

場面に要る物は、`bun scripts/search.ts find "砂浜" "手紙を渡す"` のように並べると、場所・動き・物に分けて候補が出ます（埋め込み検索も使うので、下の接続設定が要ります）。部品の名前が分かれば `bun run film catalog things/mug` で実装と使用例を探せます。説明文や別名から探すときは、ローカルの SQLite 索引を作ります。

```sh
bun scripts/search.ts index --text-only
bun scripts/search.ts text "湯のみ 取っ手"
```

先頭の [`props/mug`](catalog/props/mug.md) を開くと、取っ手を外して湯のみにする方法や、小道具を使う台本が読めます。

**場面から探す**ときは、LARM の ruri で文をベクトルに変換します。[接続設定](docs/catalog.md#sqlite-で部品を探す)を済ませてから実行してください。

```sh
bun scripts/search.ts index
bun scripts/search.ts vector "朝食でマグカップにコーヒーを注いで飲む" --limit 3
```

モデルを直したら、[絵と説明文を照合](docs/catalog.md#モデルを更新したとき)してから索引を更新します。[1件登録](docs/catalog.md#説明文を1件だけ登録する)は `bun scripts/notes/register.ts catalog/props/mug.md`、[未変換の説明文をまとめて処理](docs/catalog.md#未変換の説明文を順番に処理する)するには `bun scripts/notes/fill.ts` を使います。

| 作りたいもの | 手引き |
| --- | --- |
| 物の形や動き | [アルゴリズム](docs/algorithms.md)・[日用品と GLB](docs/things.md)・[共通の模型](docs/commons.md)・[馬](docs/horses.md) |
| 室内や街並み | [部屋](docs/rooms.md)・[広場と水辺](docs/grounds.md)・[ホールと劇場](docs/venues.md)・[野球場とサッカー場](docs/stadiums.md)・[体育館とアリーナ](docs/gyms.md)・[場所と舞台](docs/places.md) |
| 乗り物 | [飛行機](docs/planes.md)・[客室と貨車](docs/cabins.md)・[駅](docs/stations.md) |
| 天体や効果 | [太陽系](docs/solar.md)・[魔法](docs/spells.md) |

[モデル作成の決まり](docs/rules/models.md) · [部品の説明文](docs/catalog.md) · [制作スクリプト](scripts/README.md)

## chat

Web アプリの chat に「なぜ」「どうやって」と聞くと、AI が[値を変えられる3Dの模型](docs/made.md)をその場で書きます。

[仕組みの実験](docs/explain.md)では、質問に合わせて図や立体を表示し、条件を変えて結果を比べられます。まずは通信せずに試せる HTML を作ります。

```sh
bun scripts/explain.ts
```

1. 出力先の `artifact.html` を開くと会話の横に、`canvas.html` を開くと回答の中に模型が出ます。
2. 「12枚と24枚の歯車の回転比は？」と入力します。小さい歯車が1回転すると、大きい歯車は逆向きに半回転します。
3. 「歯車対」を押して立体を表示し、歯の数を変えて比べます。

[AI 版の開き方](docs/explain.md#開き方) · [台本を演じる仕組み](docs/play.md) · [工程表とフロー図](docs/diagram.md) · [chat・台本実行・図解の決まり](docs/rules/generative-3d.md)

## Eumenes の背景

`@eumenes/backdrops` は **宇宙旅行・車窓・海中探索・散歩・飛行** の5テーマと、それに要る部品だけを Eumenes に配布します。モンサンミッシェルはこのリポジトリで見られる6つ目のテーマです。

[背景ギャラリー全36枚](docs/gallery.md) · [テーマの動きと設定](docs/themes.md) · [描画部品](docs/avatar-parts.md) · [アプリへの組み込みと API](docs/package.md) · [取り込みの決まり](docs/rules/backdrops.md)

## 開発に参加する

[AGENTS.md](AGENTS.md) から作業に関係する規則を選んでください。変更後は `bun run verify test/rooms.test.ts` のように対象の試験を指定します。確認用の画像、動画、検索索引は `verification-reports/` に出ます。

[検査方法](docs/rules/development.md) · [生成物の置き場所](docs/rules/files.md) · [設計と検証記録](spec/README.md) · [Web アプリの保守](studio/README.md) · [MIT ライセンス](LICENSE) · [第三者の素材とライセンス](THIRD-PARTY-LICENSES.txt)
