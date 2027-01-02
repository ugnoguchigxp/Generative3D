# パラメトリック演者を src/ 層へ移す計画

2026-12-31　**段1〜4完了・移行起因の検証全合格・ベースライン完全一致**（計画書第2稿・Opus5.6・Astra6.3 指摘反映済み）

関連：[開発規則・層の境界](../../docs/rules/development.md)　[作品を演じる仕組み](../../docs/play.md)　[人の作り手](../../scripts/people/README.md)　[層の検査](../../test/parts-boundary.test.ts)　[人物生成の評価と改善案](people-review-2026-12-26.md)

## 1. 着手の前提条件

移動元の3フォルダ（`scripts/people/`・`scripts/play/acting/`・`scripts/play/crowd/`）に、未コミットの変更が **48ファイル（うち未追跡10ファイル）** ある。作業中の変更と移動が混ざるのを防ぐため、**これらを先に整理・コミットして対象3フォルダの作業ツリーをクリーンにしてから段2（ファイル移動）へ着手する**。

> **段1の実施状況（2026-12-31）**：合意に基づき、ファイル移動を伴わない段1（事前分離とベースライン採取）を完了した。
> - `scripts/people/scene.ts` から `file.ts` の動的 `import("./file")` を削除し、`parts(plain?)` を返す形へ分離（`scripts/people/file.ts` で `Parts` 型を export）。`scripts/people/creator-page.ts` と `scripts/people/sheet-page.ts` 側で `fileOf(await stage.parts(...))` を呼ぶ形に変更。
> - `scripts/play/acting/ready.ts` を新設し、`scripts/play/acting/index.ts` と `scripts/play/asked.ts` の両方が参照する形へ反転。
> - `scripts/people/fit.ts` から `node:fs`・`node:path`・`readModel`・CLI 実行部を切り離し、`scripts/people/fit-cli.ts` へ分離（`FACE_KEYS` を export）。
> - ベースラインハッシュを `verification-reports/people-to-src-baseline/baseline.json`（git 管理外）に保存（造形6体・演技10姿勢・GLB 3本。`Number.isFinite` 検証・`--verify` 再実行の自己一致を確認）。
> - 検証：`fmt`・`lint`（対象9ファイル）・`deadcode` 合格、関連単体試験7ファイル（51 pass / 0 fail）合格、`bun check` は対象ファイルにエラーなし（既存の `src/stages/rooms/furnish.ts` 2件のみ）。`sheet-page.ts` 経由の GLB 書き出しは実 Chromium（`openStudio().file(...)`）で3本とも決定論的に成功。`browser/people.spec.ts` は別セッションの全試験が稼働中でロック待ちのため未実行（整理・段2着手前に要実行）。

## 2. 現状と課題

現在 `src/` 配下に `people/`・`acting/`・`crowd/` は存在しない。パラメトリック演者の本体はすべて `scripts/` 配下に滞留している。

| 領域 | 場所 | 規模 |
| --- | --- | --- |
| 演者生成コア＋制作ツール群 | `scripts/people/` | `.ts` 156本（＋`worlds/` 15本）、`creator.html`、`landmarks.swift`、`people.bin`（5.9 MB）、`GNM-LICENSE.txt`、`README.md`（約46,546行） |
| 演技・IK・表情エンジン | `scripts/play/acting/` | `.ts` 70本（約20,620行） |
| 群衆描画 | `scripts/play/crowd/` | `.ts` 22本（約4,512行） |

これにより、次の課題がある。

1. **依存の逆転・滞留**：`film/`・`studio/`・`browser/`・`test/`・`scripts/` の計 211 ファイルが `scripts/people`・`scripts/play/acting`・`scripts/play/crowd` を直接参照している。
2. **境界検査の対象外**：約7万行の中核コードが [`test/parts-boundary.test.ts`](../../test/parts-boundary.test.ts) の層境界チェックや、`Math.random`・`Date.now`・`performance.now` 禁止チェック、パッケージ公開管理の対象から外れている。
3. **責務の混在と動的依存**：`scripts/people/` の中に純粋な生成計算と、CLI・GLB 書き出し・Playwright 撮影・作成画面・似顔絵検索ツールが同居している。`scripts/people/scene.ts:214` は残留側の `file.ts` を動的 `import("./file")` しており、そのまま移すと [`test/parts-boundary.test.ts`](../../test/parts-boundary.test.ts) の AST 検査（`ImportKeyword` も収集）に落ちる。また `scripts/play/acting/index.ts` の `castOf()` 内に、`portrait` 指定時の未指定顔ダイヤル補完が入り込み、生成側と演技側の責務が曖昧になっている。
4. **配布対象への意図せぬ混入リスク**：現行の [`package.json`](../../package.json) の `files` は `["src", "!src/themes/mont", ...]` で `src/` 全体を含むため、`exports` を据え置いても除外指定なしで移すと新設する3層と `people.bin`（5.9 MB）がそのまま配布パッケージに入ってしまう。
5. **資産参照の散在**：`people.bin` は 63 ファイル・79 行で言及されており（うち `docs/`・`README.md` 以外の実ファイル 61 本、派生 `court-people.bin.gz` のみ参照する 4 本を除くと `people.bin` 自体は 59 本）、参照方法も `URL`・`Bun.file`・`fetch("/people.bin")` が混在している。

## 3. 配置方針と層境界

[開発規則](../../docs/rules/development.md#境界)（「`src/` の外部依存は `three` と `src/play/` の `zod` のみ」「制作・検索・CLI・外部API・DB は `scripts/` 側」「`src/` から制作側を読まない」）に従い、純粋計算＋three.js 描画を `src/` に移し、CLI・外部ツール・制作支援を `scripts/` に残す。

**配布対象からの除外を必須の実装条件とする。** `package.json` の `files` は `src/` 全体を収録するため、背景だけを配布する現行契約を守る目的で、既存の `!src/themes/mont` と同様に **段2で `!src/people`、段3で `!src/acting`・`!src/crowd` を `files` へ明示追加する**（将来のパッケージ公開可否は別判断）。

### `src/` に新設する3層（案）

| 新設する層 | 移す内容 | 許可する依存 | 制約・配布設定 |
| --- | --- | --- | --- |
| `src/people/` | 演者生成コア `.ts` 133本（`scene.ts` とそれが使う `laid.ts` を含む）＋ `worlds/` 15本 ＋ `assets/people.bin`・`assets/GNM-LICENSE.txt` | 自分、`algorithms/`、`things/`（`holster.ts` の `things/pistol`）、`player/` の型のみ（`actor.ts` の `type Lit`）、`three` | DOM（`document.createElement("canvas")`）は描画側の `actor.ts`・`scene.ts`・`laid.ts` に限定。`Math.random`・`Date.now`・`performance.now` を禁止。`package.json` の `files` に `!src/people` を追加 |
| `src/acting/` | 演技・IK・表情・小道具連携 `.ts` 67本 | 自分、`people/`、`algorithms/`、`play/`、`player/`、`props/`（`reaching.ts` の `props/made` の `followed` を明示許可するか共通化）、`three` | `Math.random`・`Date.now`・`performance.now` を禁止。`package.json` の `files` に `!src/acting` を追加 |
| `src/crowd/` | 単一 `SkinnedMesh` 群衆描画 `.ts` 22本 | 自分、`people/`、`acting/`、`algorithms/`、`play/`、`player/`、`props/`（`chess.ts`・`seats.ts`・`stoa.ts` の `props/modelled`、`index.ts` の `props/cel`）、`three` | `Math.random`・`Date.now`・`performance.now` を禁止。`package.json` の `files` に `!src/crowd` を追加 |

`src/people/assets/people.bin` は [`test/kept-files.test.ts`](../../test/kept-files.test.ts) の既存の `.bin` 許可規則 `"src/**/assets/**"` にそのまま収まる。

### `scripts/` に残す制作・CLI・ツール群

| 場所 | 残すファイル | 理由 |
| --- | --- | --- |
| `scripts/people/`（元データ圧縮） | `reduce.ts`、`npz.ts` | `meshoptimizer`、`node:zlib` 依存 |
| `scripts/people/`（GLB 書き出し） | `file.ts`、`make.ts` | `@gltf-transform/*`、`node:util` 依存 |
| `scripts/people/`（作成画面・確認撮影） | `creator.ts`、`creator.html`、`creator-page.ts`、`page-panels.ts`、`page-parts.ts`、`page-thumbs.ts`、`page-ui.ts`、`look.ts`、`sheet-page.ts`、`studio.ts` | `@playwright/test`、`node:path`、`../workshop` 依存 |
| `scripts/people/`（似顔絵検索・評価・Vision） | `find-portrait.ts`、`likeness.ts`、`likeness-critic.ts`、`likeness-sheet.ts`、`portrait-balance.ts`、`landmarks.swift`、`portrait-card.ts`、`portrait-search.ts`、`portrait-hair.ts`、`portrait-measures.ts`、`fit.ts` | `zod`、`sharp`、`node:fs`、`../cast/*` 依存（`fit.ts` は段1で純粋部と CLI 部を分離） |
| `scripts/people/`（文書） | `README.md` | 移行後の入口に合わせて更新 |
| `scripts/play/acting/` | `look.ts`、`look-page.ts`、`look-actings.ts` | `@playwright/test`・`../made`・`../registered`・`../../workshop` 依存（[`knip.json`](../../knip.json) の対象を維持） |
| `scripts/cast/`・`catalog/people/` | すべて | 人物レジストリ・検索・差し替え CLI |

> **確認済みの残留ファイル参照（訂正）**：第1稿では「1件のみ」と記していたが、正しくは **`scene.ts → laid.ts`（静的 import、`src/people/` へ同梱）** と **`scene.ts:214 → file.ts`（動的 `import("./file")`、段1で分離）** の **2件** である。

## 4. 移行前に解消すべき依存と必須更新対象

1. **`scene.ts` から `file.ts` への動的 import の分離（段1）**
   - [`scripts/people/scene.ts`](../../scripts/people/scene.ts#L209-L227) の `file()` は `await import("./file")` で `fileOf` を呼んでいる。
   - 呼び出し元は [`scripts/people/creator-page.ts:409`](../../scripts/people/creator-page.ts#L409) と [`scripts/people/sheet-page.ts:74`](../../scripts/people/sheet-page.ts#L74) の2か所のみで、どちらも `scripts/people/` に残る。
   - `scene.ts` は書き出し用の材料（`model`, `rig`, `dressed`, `closed`, `motions`, `laid`, `tone`, `cloth`）を返すだけにし、上記2か所で直接 `fileOf(...)` を呼ぶ形へ段1で分離する。
2. **[`scripts/notes/bodies.ts:14`](../../scripts/notes/bodies.ts#L14)（最重要キャッシュ鍵）**
   - `codeOf()` が `scripts/people/**/*` と `scripts/play/{*,acting/**/*}.ts` の更新時刻から体格寸法キャッシュの鍵を生成している。
   - 移動後に更新を忘れると **エラーを出さずに古い寸法を使い続ける** ため、段2で `src/people/**/*`、段3で `src/acting/**/*` へ必ず更新する。
3. **[`scripts/film/catalog.ts:95-97, 133-135`](../../scripts/film/catalog.ts#L95-L138)（検索対象とスキル判定）**
   - 候補スキャンの glob（`scripts/people/**/*.ts`、`scripts/play/acting/**/*.ts`）と、スキル名を決める接頭辞（`people/` → `film-cast`、`play/acting/` → `film-acting`）の両方を、段2で `src/people/`、段3で `src/acting/`（および `src/crowd/` の扱い確認）に合わせて更新する。直さないと人と演技の部品が検索に出なくなる。
4. **`works/` の JSON 4本（段3）**
   - 以下4本が `../../scripts/play/acting` をパスで読んでいる。型検査の対象外のため、作品を組み立てるまでパス切れに気付けない。段3で `src/acting` へ更新し、作品組み立てと関連試験で検証する。
     - `works/the-cold-stove-florist/acting.json`
     - `works/the-cold-stove-florist/reach.json`
     - `works/vinland/crew.json`
     - `works/vinland/lab-hand.json`
5. **人体データ移動に連動する追跡先・生成先（段2で同時更新）**
   - `people.bin` の移動と同じ段で以下を更新し、差し替え検知漏れや旧パスへの誤出力を防ぐ。
     - [`studio/scripts/dev-cache.ts:25`](../../studio/scripts/dev-cache.ts#L25)（および `dev-cache.test.ts`・`neighbours.test.ts`）
     - `scripts/people/reduce.ts:639`（再生成出力先）
     - `scripts/people/creator.ts:10, 17`（埋め込み読み込み先）
     - ほか 59 ファイルの `scripts/people/people.bin` / `people.bin` 参照（`film/people.ts`、`studio/shared/stage/people.ts`、`scripts/play/{build,theater,shore}.ts`、`scripts/explain/build.ts`、`scripts/grounds/build.ts`、`scripts/cast/make.ts`、`scripts/write/measure.ts`、`scripts/judge/acting.ts`、`test/*`、`browser/*`、`docs/rules/files.md` など）
     - [`test/kept-files.test.ts`](../../test/kept-files.test.ts) の `.bin` 許可から `"scripts/people/people.bin"` を削除
6. **[`knip.json`](../../knip.json) の早期更新（段2）**
   - `src/**` は `knip.json` の `project` 対象のため、段2で `src/people/` へ移した時点で `scripts/people/` 側からのみ使われる約10件が未使用判定され、段2の `bun run verify` が落ちる。段2で `knip.json` の `entry` 更新・不要エクスポート整理を行う。
7. **`scripts/play/acting/index.ts` → `../asked` の `ready`**：`ready`（`["plain", "left", "right", "open"]`）を `src/people/` または `src/acting/` へ移し、`scripts/play/asked.ts` が逆に参照するよう反転する。
8. **`scripts/people/fit.ts` の混在**：純粋計算関数（`fitFace`・`solveLinear`・`measureFace`）と末尾の CLI 処理（`node:fs`・`fetch`・`openStudio`）が同居しているため、段1で純粋部と CLI エントリを分離する（配置は `portrait-search.ts` 群とともに `scripts/people/` に残す前提）。
9. **`scripts/play/acting/people.ts` の整理**：[説明文](../../docs/play.md#層)にもある通り「人の作り手が `scripts/people/` にある間の仮窓口」だったため、段3で廃止し、`src/people/` 側の明示的な入口へ整理する。
10. **挙動不変を保つ**：移動作業と機能変更・大規模リファクタリングを混ぜない。`castOf()` の顔補完移動や巨大ファイル分割は段5として切り離す。

## 5. 段階的な移行手順

| 段 | 作業内容 | 完了の目安 |
| --- | --- | --- |
| **段1：事前分離とベースライン記録（挙動不変）** | ① `scene.ts:214` の動的 `import("./file")` を分離し、`creator-page.ts:409`・`sheet-page.ts:74` で `fileOf` を呼ぶ形へ変更 ② `ready` 定数の独立、`fit.ts` の純粋部/CLI 部分離 ③ **挙動不変ベースラインの記録**：固定シード群（成人男女・子ども・複数衣装）と固定再生時刻（待機・歩行・把持・表情・乗馬）を決め、頂点・関節位置、`acting()` の骨行列・`root`・`holds`、GLB（通常・`--plain`）主要データの各ハッシュを `verification-reports/`（git 管理外）へ保存 | 分離変更後の既存試験が通り、比較用ベースラインが採取済みであること |
| **段2：`src/people/` 新設と移行** | 生成コア133本（`scene.ts`・`laid.ts` 含む）＋ `worlds/` 15本 ＋ `assets/people.bin`・`assets/GNM-LICENSE.txt` を `src/people/` へ移動。**同一段で** `package.json` の `files` に `!src/people` を追加、`studio/scripts/dev-cache.ts`（＋関連テスト）・`scripts/people/reduce.ts`・`scripts/people/creator.ts`・`scripts/notes/bodies.ts`（`src/people/**/*`）・`scripts/film/catalog.ts`（`src/people/**/*.ts` と接頭辞）・`knip.json`・`test/parts-boundary.test.ts`・`test/kept-files.test.ts` および全参照を更新 | `src/people/` から `scripts/` への参照0件、配布除外済み、Studio 契約試験3本・`browser/people.spec.ts`・ベースライン一致（頂点・GLB） |
| **段3：`src/acting/` と `src/crowd/` の新設と移行** | 演技67本を `src/acting/`、群衆22本を `src/crowd/` へ移動（撮影用 `look*.ts` 3本のみ `scripts/play/acting/` に残留）。`scripts/play/acting/people.ts` を廃止。**同一段で** `package.json` の `files` に `!src/acting`・`!src/crowd` を追加、`film/`・`studio/`・`scripts/`・`test/`・`browser/` の全 import、`works/` の JSON 4本、`scripts/notes/bodies.ts`（`src/acting/**/*`）、`scripts/film/catalog.ts`（スキャン対象と接頭辞）、`knip.json`、`test/parts-boundary.test.ts`（`acting`・`crowd` 層の依存規則と禁止 API チェック）を更新 | 全関連試験通過、配布除外済み、ベースライン一致（頂点・骨行列・GLB） |
| **段4：文書更新と全体検証** | `docs/play.md`、`docs/rules/files.md`、`docs/rules/development.md`、`scripts/people/README.md` を新配置に合わせて更新。全体検証・残りのブラウザ試験・`works/` JSON 4本の作品組み立てを確認 | 全体検証・ブラウザ試験・作品組み立てで回帰ゼロ |
| **段5（後続・別合意）：構造整理と表現改善** | 巨大ファイル分割（`act.ts` 1,630行、`hair-sheets.ts` 1,572行、`paint.ts` 966行、`manners.ts` 965行）、`castOf()` 暗黙補完の `src/people/` 側統合、および [`people-review-2026-12-26.md`](people-review-2026-12-26.md) の改善案・ステートレス揺れもの等の検討 | 別計画・別合意で管理 |

## 6. 検証方法と合格条件

`test/versions.test.ts` は描画結果や GLB の変化を検出しないため、段1で採取するハッシュ比較を合格条件の中核に置く。

- **段1**：固定シード・固定時刻でのハッシュ記録（① `dresser().dress()` の頂点・関節位置 ② `acting()` の骨行列・`root`・`holds` ③ 通常・`--plain` GLB の主要データ）を完了し、分離変更後の既存関連試験を通過させる。
- **段2**：
  - `bun run verify test/parts-boundary.test.ts test/kept-files.test.ts test/versions.test.ts` および `test/people*.test.ts`（`knip.json` 更新を含めて通す）
  - Studio 契約試験3本：`studio/scripts/dev-cache.test.ts`、`studio/scripts/build-contract.test.ts`、`studio/scripts/neighbours.test.ts`
  - ブラウザー試験：`browser/people.spec.ts`
  - ベースラインハッシュ一致（頂点・GLB）
- **段3**：
  - `bun run verify test/parts-boundary.test.ts test/versions.test.ts` および `test/acting*.test.ts`・`test/cast*.test.ts`・`test/riding*.test.ts`・`test/worn-*.test.ts`・`test/film-vinland-lab.test.ts` 等
  - ベースラインハッシュ一致（頂点・骨行列・GLB）
- **段4**：
  - `bun run verify:all`（共通層の変更に該当するため最後に1回）
  - 残りのブラウザー試験：`browser/faces.spec.ts`、`browser/film-portrait.spec.ts`、`browser/play.spec.ts`
  - `works/` の JSON 4本を含む作品組み立ての確認
- **配布確認**：`package.json` の `files` 除外（`!src/people`・`!src/acting`・`!src/crowd`）により、背景配布パッケージに3層と `people.bin` が含まれないこと。
- **合格条件**：移行前後でベースラインハッシュが一致し（挙動不変）、すべての境界・契約・関連試験が通過すること。

## 7. 合意を取りたい決定事項

1. **層の構成**：`src/people/`・`src/acting/`・`src/crowd/` の3層分離（推奨）か、`src/people/` 配下へのネストか。
2. **将来的なパッケージ配布**：段2・段3での `files` 除外（`!src/people`・`!src/acting`・`!src/crowd`）を必須とした上で、まずリポジトリ内 `src/` 整備のみ完了させ、将来の公開可否（`people.bin` 5.9 MB と Apache-2.0 写し含む）は別判断にしてよいか（推奨）。
3. **`portrait-search.ts` 系の配置**：`zod` 依存があるため制作側（`scripts/people/`）に残すか（推奨）、`src/people/` へ移して境界例外を認めるか。
4. **移行と構造改善の順序**：まず挙動不変の移動と境界テスト化（段1〜4）を完了させ、巨大ファイル分割や表現・API 改善は段5として分離してよいか（推奨）。

## 8. 実施結果（2026-12-31）

- **段1**：`scene.ts`/`file.ts` 分離、`ready.ts` 独立、`fit.ts`/`fit-cli.ts` 分離、ベースライン採取（`verification-reports/people-to-src-baseline/baseline.json`：造形6体・演技10姿勢・GLB 3本、`Number.isFinite` 検証済み）。
- **段2（`src/people/`）**：150ファイル（`.ts` 133本＋`worlds/` 15本＋`assets/people.bin`・`assets/GNM-LICENSE.txt`）を `src/people/` へ移動。`src/people/index.ts` 新設、145ファイルの import/パス更新、`package.json` の `files` に `!src/people` 追加、`scripts/notes/bodies.ts`・`scripts/film/catalog.ts`・`test/kept-files.test.ts`・`test/parts-boundary.test.ts`・`knip.json` 更新、`hair.ts`・`wear.ts` の重複 re-export 整理。
  - Studio `dev-cache.test.ts`（5/5）・`neighbours.test.ts`（10/10）合格。`build-contract.test.ts` はテスト内ハードコード 30s タイムアウトで切れたため `bun run --cwd studio build:web --outDir /tmp/studio-build-check` で直接確認し合格（50s、`index.html`・`court-people.bin.gz`・`profiles.json` 生成確認後に削除）。
  - 単体試験バッチ 2A〜2C（計34ファイル）：**265 pass / 0 fail**。ベースライン照合：**全件一致**。
- **段3（`src/acting/`・`src/crowd/`）**：演技67本・群衆22本を移動、`scripts/play/acting/people.ts` 廃止、191ファイルの import/パス更新、`works/` JSON 4本（30参照 OK/0 bad）、`scripts/explain/episodes/plan.ts`・`checks.json`（`room.ts` の import パス書き換えのみの `renderer` ハッシュ更新、`benches.ts` の `geomOk: true`）、`package.json` の `files` に `!src/acting`・`!src/crowd` 追加、`scripts/notes/bodies.ts`・`scripts/film/catalog.ts`・`test/parts-boundary.test.ts` 更新。
  - 単体試験バッチ 3A〜3D＋再確認（計43ファイル）：3A 286 pass / 0 fail、3B 243 pass / 1 fail（`test/acting-sitting.test.ts:350`：`head: 0.0705` vs 上限 `0.06`。直前コミット `1765c810` が `act.ts` 等を変更済みで移行とは無関係）、3C 83 pass / 2 fail（`checks.json` 更新後の再確認で `test/explain-episodes.test.ts`・`test/the-cold-stove-florist.test.ts`・`test/film-vinland.test.ts` 20 pass / 0 fail）、3D 105 pass / 0 fail。ベースライン照合：**全件一致（6 dressed / 10 acting / 3 glb）**。
- **段4（文書・配布除外・最終検証）**：`docs/play.md`、`docs/rules/files.md`、`docs/rules/backdrops.md`、`docs/greek-town.md`、`scripts/people/README.md` ほかコメント・パスを更新。
  - 配布除外確認：`bun pm pack --dry-run` で `people`/`acting`/`crowd`/`people.bin` の混入 **0 件**（1,505ファイル / 12.16 MB）。
  - 全体静的検査（`bun run verify:all` の前半）：**`✓ 整形・lint・型・使われていないコード・再生画面は共通`**（全合格。`film/sling.ts:144:16` は既存の警告扱い）。
  - `bun run verify test/parts-boundary.test.ts test/kept-files.test.ts test/versions.test.ts`：**19 pass / 0 fail**（4,869 expect）。
  - ブラウザー試験4本（計33件）：**33 pass / 0 fail**（`browser/film-portrait.spec.ts` 1/1、`browser/play.spec.ts` 19/19、`browser/faces.spec.ts` 12/12、`browser/people.spec.ts` 1/1）。初回で失敗した陳腐化期待値2か所（`browser/people.spec.ts:72` の動作数 6→10、`browser/faces.spec.ts:77-79` の mood/mouth 配列長 7→13）を修正して全合格。
  - `bun run verify:all`（497ファイル・10,217テスト、29m51s）：静的検査5項目は **`✓ 整形・lint・型・使われていないコード・再生画面は共通`**（既存の `film/sling.ts:144:16` 警告のみ）。テストは **10,195 pass / 22 fail / 19 errors**。移行起因は2件（`test/film.test.ts:163` のスキル内旧パス、`test/size.test.ts:53` の移行5ファイル内の 400 行超関数8個）のみ。
  - 移行起因2件の解消：
    1. スキル文書7本（`.agents/skills/film-animation/SKILL.md`、`.agents/skills/film-cast/SKILL.md`、`.agents/skills/film-acting/SKILL.md`、`.agents/skills/film-acting/references/{handoff,gaze,seating}.md`、`.claude/skills/theater-motion/SKILL.md`）の旧パスを更新（残留ファイルは維持）。全スキル文書のパス実在チェック 0 missing。
    2. 挙動不変の関数抽出で `test/size.test.ts` の 400 行制限に対応（`test/size.test.ts` は無変更）：`src/crowd/equipment.ts`、`src/crowd/shape.ts`、`src/acting/tumbling.ts`、`src/people/paint.ts`、`src/acting/act.ts`（1,895行）。
  - 最終確認：`fmt`・`lint`（5ファイル 0 problems）、`bun run deadcode`（0 issues）、`bun pm pack --dry-run`（`src/{people,acting,crowd}` / `people.bin` 0件。なお現在の `package.json` の `files` は背景用の明示許可リスト方式）、ベースライン照合 **`OK: baseline matched (6 dressed, 10 acting, 3 glb)`**。
  - 影響・失敗試験11本（`bun scripts/tests.ts`）：**132 pass / 1 fail**（`test/size.test.ts`、`test/parts-boundary.test.ts`、`test/kept-files.test.ts`、`test/versions.test.ts`、`test/people*.test.ts`、`test/acting*.test.ts` 全合格）。
  - 無関係な既知・他セッション要因（未変更）：
    - `test/film.test.ts:159`：`.agents/skills/film-scene-describe/SKILL.md:12` の `references/review.md#分担する`（移行と無関係な `#anchor` 検査失敗）
    - `bun check`：`scripts/animals/creator-page.ts:344`（`MadeAnimal` に `ms` が無い）
    - `verify:all` 時：`test/algorithms.test.ts:489` のハッシュ差、`film/caption.ts` の他セッション編集中競合19エラー（`drawDialogue`）
