---
name: film-assets
description: 場面に要る舞台・小道具・模型・人の動きを、部品検索 CLI の全文検索と埋め込み検索で探して再利用する。新作の部品選び、既存場面の差し替え、模型を作る前に使う。
---

# 部品を探して撮る

## いまある部品から選ぶ

**部品を置く・差し替える・作る前に `bun scripts/search.ts find` を実行する。合う部品が無いときだけ作る。** 舞台、小道具、模型、動き、効果が対象。背景の木・山・建物、仮置き、作品 JSON の中で箱や球を組んで形を作る場合も含む。舞台全体が合わない場合は、木や車両などを個別に引いて組み合わせる。

1. 台本かカット表から、場面ごとに要る物を**場所・物・動きに分けて**、1行に1つの短い句で書き出す。1文に全部を入れると、句どうしが混ざって、合う舞台が出てこない。
2. まとめて引く。句は並べても、1行に1つ書いたファイルで渡してもよい。

```sh
bun scripts/search.ts find "砂浜" "海に浮かぶ帆船" "手紙を渡す"
bun scripts/search.ts find --from verification-reports/film/parts.txt --limit 6
```

全文検索と埋め込み検索の両方で探し、句ごとに場所・動き・物を近い順に出す。索引は、その時の `catalog/` とコードに合わせて先に更新される。動きは `gesture/wave` のように、台本の `do` と `how`（表情は `mood`）の名前で出る。

3. 上から3つは[説明文](../../../docs/catalog.md)を開き、「向く」「向かない」、種類の表、置き方で選ぶ。類似度は順番を付けるための数で、合うかどうかは決めない。物で0.85に届かないときは、別の物のことが多い。
4. 合う物が無ければ、言い換え、もっと広い言葉、英語で引き直す。1語なら `bun scripts/search.ts text 帆船` が、説明文の中まで探す。使えそうな物が1つ見つかったら、`bun scripts/search.ts near props/sloop` で似た物も見比べる。
5. 選んだ結果を、制作メモの**「使う部品」の表**に残す。列は、場面、要る物、使う部品と値、無いときに引いた句と近い物が合わない理由。改稿では足す場面と差し替える部品を引く。検索に失敗した場合は理由を残し、再利用できるところから進める。

### 作ってよいとき

次の順に試し、どれでも足りなかった物だけを作る。見どころの物、寄って見せる物、1本にしか使わない物も同じ。

1. 言い換え、広い言葉、英語でも引いて、近い部品の説明文を読んだ。
2. 近い部品の値、向き、大きさ、置き方、画角を変えた。似た部品が映えるように、カットの方を直してもよい。
3. 近い部品に、値か形を1つ足すことを考えた。共通の部品は、見た目を良くするためなら直してよい。使っているほかの作品の絵も確かめる。

台本 JSON の題材（`scripts/play/tales/`）の舞台と動きだけは、合う物が無くても足さず、[今ある物で演じる](../../../.claude/skills/theater-tale/props.md)。

作る物は、表の「無い」の行に、引いた句と、近い物が合わない理由を書いてから始める（形は [film-model](../film-model/SKILL.md)、動きは [film-animation](../film-animation/SKILL.md)）。ほかの話でも使える物は、値で変えられる共通の部品にする。作った後に説明文を書いて登録すると（[film-describe](../film-describe/SKILL.md)）、次の作品から同じ命令で見つかる。

作品専用の独立した模型も、取り込んだGLBも、制作メモの「使う部品」の表に挙げる。新規の作り元は `works/<作品名>/models/` に置き、[film-describe](../film-describe/SKILL.md) で説明Markdown、全文索引、埋め込みまで仕上げる。全品の検索確認が済んでエピソードを完了とする。`film page` はこのフォルダの模型に完成した説明文があるか検査する。

## 形と状態を確かめる

使用例と見本の命令は、次のように調べる。

`bun run film catalog things/mug` で実装と使用例を調べ、`bun run film sample things/mug` で形と指定値の両端を見る。実際の液面は `examples/film/cup/main.json` で確かめる。ほかの素材も `bun run film catalog railway` のように名前を短くして探す。

太陽、8惑星、月、木星の4衛星は[太陽系模型室](../../../docs/solar.md#作品で使う)の共通モデルを優先する。準備時に [loadSun、loadMoon、loadJupiter など](../../../film/solar/model.ts) や [loadEarth](../../../film/solar/earth.ts) を一度呼び、撮影中は向き・光・影を調整する。望遠鏡や図解の静止像には [discOf](../../../film/solar/disc.ts)、接写や観測の再現には同じ模型室の計算モデルを使う。模型の台座や軸、劇中の注釈は別に付ける。

作品に水田や畑を置くときは、[共用の田畑](../../../catalog/film/farmland/field.md)で幅・水深・作付けを決める。段差のある田は[棚田](../../../catalog/film/farmland/terraces.md)、給水や取水には[用水路と水門](../../../catalog/film/farmland/irrigation.md)を組み合わせる。作品に麦やトウモロコシなどの模型があるときは、共用の作付け位置に既存の株を置く。

`bun scripts/thing.ts` で名前と指定できる値を調べる。寸法はメートル単位。
種類の選択肢と比率は各項目の説明で確認する。

マグなら `bun scripts/thing.ts mug --high=0.09 --stuff=stoneware --drink=coffee`。
出力された `verification-reports/models/things/` の WebP で側面・上面・人物との大きさを確認する。
値の両端も比べたいときは引数を名前だけにして `mug-range.webp` を開く。

`src/things/mug.ts` の `drink` は注いだときの中身の種類を決める。
形の見本では器が空のままでもよい。液面が必要なら `src/props/made-drawn.ts` の
`drawnBy` が返す物で `turns?.(1)` を呼び、作品のカメラから液面まで見えるか確かめる。

手に持たせるときは `src/things/kit/thing.ts` の握り位置と `src/props/made.ts` の
舞台座標への変換を確認する。手と取っ手の接点を本番の姿勢でもう一度撮る。
一覧に無ければ `src/props/modelled/plans.ts` と作品内のソースも探せる。
[作ってよいとき](#作ってよいとき)に当たる小物を作るか、既存の形を直すときは、[film-model の小物の仕上げ](../film-model/SKILL.md#小物の仕上げ)に従って軽量化と見比べまで行う。
