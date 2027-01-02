# 計算で作るモデルと描画を src/ 層へ移す計画

2026-12-31　**段1・段2・段3・段4a（見る場所の表）を実施・検証済み。残り：段4b（字幕 `film/caption.ts`、`works/helen-on-stage/` のコミット待ち）と段5（解説 `scripts/explain/space/`、シーンテンプレート抽出待ち）。**

> **実施状況（2026-12-31）**
> - **段1**：基準ハッシュを `verification-reports/algorithms-to-src-baseline/baseline.json` に記録し（動物33個体・毛柄38枚・動き94件・GLB 3本・White City 73メッシュ・見る場所3表）、400行超の7関数を分割（`wildlife-paint.ts`・`face.ts`・`woodland.ts`・`paint.ts`・`grounds.ts`・`halls.ts`）、`animal.ts` から `performance.now()` と `ms` を外して `scripts/animals.ts` の `check-many` と `scripts/animals/creator-page.ts` へ移した。全件ハッシュ一致を確認。
> - **段2（`src/animals/`）**：コア31本・`actor.ts`（`createFilmAnimal`）・`herd.ts`・`assets/animals.bin`（5.3 MB）を移行。`film/animals.ts` は `loadAnimalBank` のみに縮小。`test/animals.test.ts`・`test/cats.test.ts`・`test/the-cold-stove-florist.test.ts` の `skipIf`（計40件）を解除。`scripts/clean.ts`・`test/clean.test.ts`・`scripts/film/catalog.ts`・`test/parts-boundary.test.ts`・`knip.json`・`works/` JSON 5本を更新し、未使用の3宣言（`MUTED_COAT_PALETTE`・`MUTED_EYE_COLOURS`・`Affine12`）を削除。
> - **段3（`src/stages/white-city/`）**：6本を移行し、`works/current-of-light/world.json`・`examples/film/white-city/main.json`・`test/film-white-city.test.ts`（上限を 100 KB → 110 KB に変更、整形後 99,796 バイト）を更新。
> - **段4a（`src/algorithms/{hades,olympus,atlantis}/views.ts`）**：3本を移行し、呼び出し元・試験・見本 JSON・`browser/hades.spec.ts` を更新。
> - **検証**：静的検査（`fmt`・`lint`・`typecheck`・`deadcode`・`own-player`）全合格、関連単体試験14ファイル **186 pass / 0 fail**、ブラウザー試験4本（`animals`・`hades`・`olympus`・`atlantis`）**12 pass / 1 skip（`shiba.glb` 未生成） / 0 fail**、`bun pm pack --dry-run` で配布対象への混入0件（1,505ファイル / 12.16 MB）、ベースライン全件一致。`test/size.test.ts` は今回の移行対象で超過0件（既存の `src/people`・`src/crowd`・`src/acting` 8件のみ失敗）。
> - **未着手（別作業待ち）**：段4b の `film/caption.ts`（他作業で編集中）、段5 の `scripts/explain/space/`（シーンテンプレート抽出の進行中）。

関連：[パラメトリック演者を src/ 層へ移す計画](people-to-src-2026-12-31.md)（この計画の手本）　[開発規則・層の境界](../../docs/rules/development.md#境界)　[作品を演じる仕組み](../../docs/play.md#層)　[動物の作り手](../../scripts/animals/README.md)　[層の検査](../../test/parts-boundary.test.ts)　[長さの検査](../../test/size.test.ts)

対象は4つ。

- **動物**：種と値から四足の動物を作る計算と、その描画
- **White City**：1893年シカゴ万博の会場を計算で作る舞台
- **小さい物**：冥界・オリュンポス・アトランティスの「見る場所」の表と、全作品共通の字幕の描き方
- **解説の立体描画**：対話型解説の部屋・法廷・橋などを three.js で組む所

## 1. 着手の前提条件

- **演者の移動が済んでいること。** コミット `d05b9acc` で済んでいる。残っている `verify:all` は、この計画の段6でまとめて走らせる。
- **移す所に未コミットの変更が無いこと。** 2026-12-31 の時点で、移すファイルには1つも無い。ただし `works/helen-on-stage/` が別の作業で編集中で、字幕を読んでいる。段4はこの作業がコミットされてから始める。
- **解説の設計と時期をずらすこと。** `scripts/explain/space/` は、進行中の[シーンテンプレートの抽出](explain-episode-templates-2026-12-31.md)が触る。合意待ちの[人の行動の設計](explain-actions-2026-12-31.md)も同じ場所を前提にしている。段5は抽出の区切りがついてから始める。

段1〜3は、すぐ始められる。

## 2. 現状と課題

| 領域 | 場所 | 規模 |
| --- | --- | --- |
| 動物の生成コア＋制作ツール | `scripts/animals/`、`scripts/animals.ts` | `.ts` 41本（15,764行）、Blender の Python 1本、`creator.html`、`README.md` |
| 動物の描画 | `film/animals.ts`、`film/herd.ts` | 2本（450行） |
| 動物のデータ | `verification-reports/animals/animals.bin` | 5.3 MB。**git に入っていない** |
| White City | `film/white-city/` | 6本（3,433行、99,227バイト） |
| 見る場所の表 | `scripts/{hades,olympus,atlantis}/views.ts` | 3本（470行） |
| 字幕の描き方 | `film/caption.ts` | 1本（194行） |
| 解説の立体描画 | `scripts/explain/space/` | `.ts` 20本（3,252行）、`court-cast.json` |

これにより、次の課題がある。

1. **動物の作品と試験が、手元にしか無いファイルに頼っている。** `animals.bin` は git の対象外の `verification-reports/` にある。新しく取ってきたリポジトリでは4作品（`ulugh-beg`・`the-cold-stove-florist`・`ai-history`・`not-one-step`）の動物が出ない。動物の試験40件（`animals` 29、`cats` 10、`the-cold-stove-florist` 1）は、データが無いと**失敗せずに飛ばされる**。CI でも確かめられていない。
2. **境界検査の対象外。** 合わせて約19,600行が、層の境界と `Math.random`・時計の禁止、関数の長さの検査を受けていない。`film/` には層の検査そのものが無い。
3. **計算と道具の同居。** `scripts/animals/` には、純粋な計算31本と、CLI・GLB 書き出し・撮影・作成画面9本が混ざっている。
4. **依存の逆転。** `film/animals.ts` や作品の JSON が、制作側の `scripts/animals/` を読んでいる。
5. **似た物が2か所にある。** 町の本体はすべて `src/` にあるが、White City だけが `film/` にある。見る場所の表も、メディナは `src/algorithms/medina/views.ts`、ほかの3つは `scripts/` にある。

## 3. 配置方針と層境界

演者のときと同じく、計算と three.js の描画を `src/` に移し、CLI・外部ツール・制作画面を `scripts/` に残す。

### `src/` の行き先（案）

| 行き先 | 移す内容 | 許可する依存 | 制約 |
| --- | --- | --- | --- |
| `src/animals/`（**新しい層**） | 生成コア31本（11,849行）、描画2本（`film/animals.ts` の `createFilmAnimal` → `actor.ts`、`film/herd.ts` → `herd.ts`）、`assets/animals.bin` | 自分、`player` の型だけ、three.js | 乱数と時計を禁止。DOM は `toon.ts` の canvas だけ |
| `src/stages/white-city/` | 6本すべて | `stages` 層の今の決まりのまま（追加なし） | 舞台どうしは読まない。画像とモデルのファイルを持たない |
| `src/algorithms/{hades,olympus,atlantis}/views.ts` | 見る場所の表3本 | `algorithms` だけ（追加なし） | `medina/views.ts` と同じ形 |
| `src/player/caption.ts` | 字幕の描き方1本 | 何も読まない | 描く先の canvas は受け取るだけ |
| `src/explain/space/`（`explain` の中の新しい区画） | 20本と `court-cast.json`、`scripts/explain/files.ts` の `fileFor` | `explain/core`、`algorithms`、`things`、`parts`、`rooms`、`stages`、`props`、`play`、`player`、`people`、`acting`、`crowd`、three.js | 操作画面の部品とデータの取り方は外から渡す。`core`・`models` は `space` を読まない |

動物の31本は、ほかの層を1つも読んでいない。three.js を使うのも4本（`cat-surface`・`face`・`support`・`toon`）だけなので、層の決まりは最も単純になる。

`src/**/assets/**` の `.bin` は [`test/kept-files.test.ts`](../../test/kept-files.test.ts) が既に許している。`package.json` の `files` は配る物だけを書き並べる形なので、変更は要らない。

### 今の場所に残す物

| 場所 | 残す物 | 理由 |
| --- | --- | --- |
| `scripts/animals.ts`、`scripts/animals/` | `make`・`file`・`reduce`・`look`・`look-page`・`creator`・`creator-page`・`cat-panel`・`studio` の9本、`build/`、`creator.html`、`README.md` | CLI、GLB 書き出し、Blender、撮影、作成画面 |
| `film/animals.ts` | `loadAnimalBank` だけ | [`film/people.ts`](../../film/people.ts) と同じ、データを取ってくる入口 |
| `film/animal-motions/` | 2本 | どの作品も使っていない。動かす理由が無いので、参照先だけ直す |
| `scripts/{hades,olympus,atlantis}/` | `page.ts`、`page.html` | 確認画面 |
| `scripts/explain/` | 質問の解釈、AI 接続、操作画面、組み立て | [規則](../../docs/rules/generative-3d.md)どおり |

**この計画に入れない物**：`scripts/play/` の登録の一覧（15本、5,187行）。145ファイルが読み、28個の GLB と `film/` にも頼るので、別の設計にする。作品別の `parts.ts`、GLB を作る道具、音と審査のコードも動かさない。

## 4. 移行前に解消すべき依存と必須更新対象

### 先に直さないと試験に落ちる物

1. **長すぎる関数が7つある。** `src/` には「1つの関数は400行まで」の[試験](../../test/size.test.ts)があり、上限は上げない決まり。移す前に、形を変えずに分ける。

   | 場所 | 行数 |
   | --- | --- |
   | [`halls.ts`](../../film/white-city/halls.ts) `buildHalls` | 1,104 |
   | [`woodland.ts`](../../scripts/animals/woodland.ts) `shapeWoodland` | 785 |
   | [`paint.ts`](../../scripts/animals/paint.ts) `paintAnimalTexture` | 734 |
   | [`face.ts`](../../scripts/animals/face.ts) `muzzleDetails` | 574 |
   | [`wildlife-paint.ts`](../../scripts/animals/wildlife-paint.ts) `wildlifePaint` と、それが返す関数 | 488、438 |
   | [`grounds.ts`](../../film/white-city/grounds.ts) `buildGrounds` | 431 |

   `buildGrounds` は乱数を順番に引く。分けても引く順番を変えない。
2. **White City の容量の上限まで、残り773バイト。** [試験](../../test/film-white-city.test.ts)は、コードを合わせて100 KB に収めると決めている。今は99,227バイトなので、関数を分けると超える見込み。上限の扱いは7章の5で決める。
3. **動物の計算が時計を読む。** [`animal.ts`](../../scripts/animals/animal.ts#L152) が、かかった時間 `ms` を `performance.now()` で測っている。使うのは `bun scripts/animals.ts check-many` だけ。計測をそちらへ移し、`ms` を型から外す。
4. **解説の描画が、操作画面と通信を直接読む。**
   - `camera.ts` が `../controls` の `button`・`el`・`pressed` を読む。ボタンの要素は呼ぶ側から渡す。
   - `models.ts` と `court-people.ts` が、ページに埋めたデータか `fetch("./models/…")` を自分で読む。読む関数を呼ぶ側から渡す。

### 移すと同時に直す物

5. **作品の JSON（型検査の対象外）。** パスが切れても、作品を組み立てるまで気付けない。
   - 動物：`works/ulugh-beg/models.json`、`works/the-cold-stove-florist/{cat,hearth}.json`、`works/ai-history/dog.json`、`works/not-one-step/goat.json`
   - White City：`works/current-of-light/world.json`、`examples/film/white-city/main.json`
   - 見る場所：`examples/film/{hades,olympus}/main.json`
   - 字幕：`"film/caption"` を読む43ファイル
6. **動物を読むコード25ファイル。** `film/` 4、`scripts/animals` に残る側と CLI 10、`scripts/stage-props/`（ヤギと牧羊犬）7、`scripts/film/the-cold-stove-florist/parts.ts`、試験3。
7. **`animals.bin` の置き場所を書いた所。** 1つでも残ると、古いデータを読むか、作り直しが別の場所へ出る。
   - 読む側：`film/animals.ts`、`scripts/animals/studio.ts`（`DEFAULT_ANIMALS_BIN`）、`scripts/animals/look-page.ts`
   - 作る側：`scripts/animals/reduce.ts` の出力先
   - 試験：`animals`・`cats`・`the-cold-stove-florist`。git に入れるので、「無ければ飛ばす」をやめて必ず走らせる
   - 掃除：`scripts/clean.ts` の「残す物」と `test/clean.test.ts`、`docs/rules/files.md` から外す
   - 説明：`scripts/animals/README.md`、`scripts/stage-props/goats.ts`、各ファイルの冒頭
8. **素材の検索。** [`scripts/film/catalog.ts`](../../scripts/film/catalog.ts#L95) の探す範囲に `animals` を足す。案内する手引きは今と同じ `film-assets` のままでよい（`film-cast` は人の配役用）。足さないと、動物が `bun run film catalog` に出なくなる。
9. **確認済みの配置の照合値。** [`episodes/plan.ts`](../../scripts/explain/episodes/plan.ts#L39) は、`space/room.ts` の中身のハッシュを `checks.json` の6件と比べる。移すと import の行が変わって全件が外れる。**import 以外に差が無いことを確かめてから**、パスとハッシュを直す。`episode-templates.ts:63` と `test/explain-discovery.test.ts:551` は、パスを文字列で持っている。
10. **層の検査と未使用の検査。** [`test/parts-boundary.test.ts`](../../test/parts-boundary.test.ts) に `animals` 層と `explain/space` の決まりを足す。`scripts/animals/` は今 [`knip.json`](../../knip.json) の対象外なので、`src/` に移すと使われていない export が初めて見つかる。道具だけが使う物は `entry` に書き、誰も使わない物は export を外す。
11. **文書。** `docs/play.md` の層の表、`docs/film.md`、`docs/hades.md`、`docs/atlantis.md`、`docs/explain.md`、`docs/rules/generative-3d.md`、`.claude/skills/theater-tale/SKILL.md`、`spec/.todo/` で場所を名指ししている設計書。`spec/.archived/` は当時の記録なので直さない（演者のときと同じ）。

**挙動不変を保つ。** 移動と、見た目や機能の変更を混ぜない。関数を分けるのは段1に限り、段2以後は import とパスだけを変える。

## 5. 段階的な移行手順

| 段 | 作業内容 | 完了の目安 |
| --- | --- | --- |
| **段1：基準の記録と事前分離（移動なし）** | ① **先に**今のコードで基準のハッシュを採る（6章） ② 長すぎる7つの関数を分ける ③ `animal.ts` から計測を外す | 分ける前後でハッシュが全件一致。関連試験が通る |
| **段2：`src/animals/` の新設** | 生成コア31本、描画2本、`animals.bin` を移す。同じ段で、参照25ファイル、作品の JSON 5本、データの置き場所、検索、掃除、層の検査、`knip.json` を直す | `src/animals/` から外への参照は `player` の型と three.js だけ。動物の試験40件が飛ばされずに通る。ハッシュ一致 |
| **段3：White City** | 6本を `src/stages/white-city/` へ移す。作品と見本の JSON 2本、試験、`docs/film.md` を直す | 層の検査が決まりの追加なしで通る。ハッシュ一致 |
| **段4：小さい物** | 見る場所の表3本と字幕1本を移す。字幕は作品の JSON 43本を機械的に置き換える | 43本すべてでパスが実在する。ハッシュ一致 |
| **段5：解説の立体描画** | ① 操作画面とデータの取り方を外から渡す形にする（移動なし） ② 20本と `court-cast.json`、`fileFor` を `src/explain/space/` へ移す ③ 照合値、層の検査、文書を直す | `src/explain/` から `scripts/` への参照0件。解説の試験とブラウザー試験が通る |
| **段6：文書と全体検証** | 層の表と各文書を直し、最後に全体の検査を1回走らせる | 移行が原因の失敗0件 |
| **後続（別の合意）** | `film/` に層の検査を付ける。`scripts/play/` の登録の一覧を移す | 別の計画で扱う |

段2・3・4は互いに独立している。どこで止めても、リポジトリは動く状態で残る。

## 6. 検証方法と合格条件

合格の中心は、演者のときと同じ**移動前後のハッシュ比較**。基準は `verification-reports/algorithms-to-src-baseline/baseline.json`（git の対象外）に置く。採ったあとにもう一度走らせ、同じ値になることを先に確かめる。

| 対象 | ハッシュを採る物 |
| --- | --- |
| 動物 | 全種と猫の全品種（番号を固定）の頂点・法線・骨・毛や角の部品、毛柄の画像、歩く・座るなど決まった時刻の骨の行列、代表3種の GLB |
| White City | `buildHalls`・`buildGrounds` が作る全メッシュの頂点、`plan.ts` の値 |
| 見る場所 | 3つの表の全項目 |
| 字幕 | 作品から選んだ長短の文の、行の分け方と描く命令の並び |
| 解説 | 部屋・法廷・橋・閘門などの、決まった条件での頂点と置き場所 |

段ごとの試験は次のとおり。どの段でも `parts-boundary`・`size`・`kept-files` を一緒に走らせる。

- **段1・2**：`animals`、`cats`、`the-cold-stove-florist`、`clean`、`film-ai-history`、`film-not-one-step`、`film-ulugh-beg`。ブラウザーは `browser/animals.spec.ts`。羊と犬とヤギと猫は、`bun run film frame` の絵を移動前と並べて見る。
- **段3**：`film-white-city`、`film-current-of-light`。空・テラス・夕方の3枚を並べて見る。
- **段4**：`hades`、`olympus`、`atlantis`、`captions` と、字幕を読む作品の試験。ブラウザーは `browser/{hades,olympus,atlantis}.spec.ts`。
- **段5**：`explain`、`explain-discovery`、`explain-scenes`、`explain-episodes`。ブラウザーは `browser/explain*.spec.ts` の4本。
- **段6**：`bun run verify:all` を1回。

移動前の状態は 2026-12-31 に確かめた。`animals`・`cats`・`the-cold-stove-florist`・`film-white-city`・`hades`・`olympus`・`atlantis`・`parts-boundary`・`kept-files`・`clean` の10ファイルで、164件すべてが通っている。

**合格条件**：ハッシュが全件一致し、関連する試験が通ること。基準を採る前から落ちていた試験は、移行と分けて報告する。

## 7. 合意を取りたい決定事項

1. **動物の置き場所**：新しい層 `src/animals/` にする（推奨）。`src/algorithms/animals/` に入れる案もあるが、そこは three.js を読めない決まりなので、4本と描画を別の場所に分けることになる。
2. **`animals.bin`（5.3 MB）を git に入れる**（推奨）。人の `people.bin`（6.2 MB）と同じ扱いになり、どこでも作品と試験が動く。[動物を作ったときの設計](../.archived/parametric-quadrupeds-2026-12-26.md)でも、git に入れる予定のまま残っていた。一度入れると、後で消しても履歴の容量は減らない。
3. **動物の描画も一緒に移す**（推奨）。人の描画が `src/people/actor.ts` にあるのと同じ形になる。
4. **White City を舞台として `src/stages/` に置く**（推奨）。ほかの舞台と同じ呼び方なので、そのまま収まる。台本から選べる舞台の一覧には、この計画では足さない。
5. **White City の容量の上限を100 KB から110 KB に上げる**（推奨）。関数を分けると、残り773バイトでは足りない見込みのため。上げない場合は、説明文か形を削ることになる。
6. **字幕を移し、作品の JSON 43本のパスを書き換える**（推奨）。`film/caption.ts` を残せば書き換えは要らないが、`film/` が `src/` へ渡すだけのファイルになる。
7. **解説の立体描画を最後に回す**（推奨）。シーンテンプレートの抽出の区切りを待つ。待たずに段4までで完了とし、段5を別の計画にしてもよい。
