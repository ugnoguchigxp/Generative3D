# Generative3D への改名調査と移行手順

2026-12-31　**GitHub・実フォルダ・画面の改名完了**。プロジェクトとホームの表示は **Generative3D**、チャット機能は小文字の **chat**。この記録の `studio/` は Web アプリの実装フォルダを指す。

## 実施結果

| 対象 | 変更前 | 変更後 | 確認結果 |
| --- | --- | --- | --- |
| GitHub | `ugnoguchigxp/eumenes_background_theme` | [ugnoguchigxp/Generative3D](https://github.com/ugnoguchigxp/Generative3D) | リポジトリ ID `1509541360`、公開範囲、既定ブランチ `main` は同じ。About と作業中のクローンの `origin` を更新。旧 URL と新 URL は同じコミット `9d03cf6c` を返した |
| 手元のフォルダ | `eumenes_background_theme` | `Generative3D` | 親フォルダで実体を改名した。新名は通常のディレクトリで、旧名のフォルダとリンクは残していない。[移動前後の照合](#2-作業フォルダ) |
| ホームの表示名 | Eumenes Studio | `Generative3D` | 見出し、タブ名、手引き、試験を更新。配信用のビルドでも確認 |
| 部品図鑑 | 旧名の見出しとタブ | 見出しは `Generative3D`、埋め込みページのタイトルは `部品図鑑 · Generative3D` | 手元の試作、配信用 HTML、試作がないときの簡易一覧に反映。外側のタブは `部品図鑑` |
| チャット機能名 | Generative3D | `chat` | ホーム、チャット画面、単体版、README の表記を統一。従来の URL `/generative3d` を維持 |
| Eumenes | 旧名の探索先・出典 | `../Generative3D` と新 URL | 取り込みスクリプト、試験、案内、移動済みのリンクを更新。確認中の tgz と manifest はそのまま。新しい出典は次回の配布で記録される |
| ほかの利用先 | 旧名の出典 | `Generative3D` | Kakudo の README、生成スクリプト、3モデルの出典と音の制作ツールの説明を更新 |
| 保存先・外部連携 | 作品、シーン、キャッシュ、MCP、LARM | 維持 | データ移行なし。配布名 `@eumenes/backdrops`、パッケージ版、公開入口、依存関係も維持 |

GitHub のリポジトリ名と About は変更済み。各作業ツリーのソース・README の変更はこの作業でコミット・push していない。背景の配布は引き続き作業の区切りに行う。

### 表記の使い分け

- **Generative3D** をプロジェクト、README の表題、ホームの見出しとタブ名に使う。末尾に Studio は付けない。
- **chat** をホームの機能名、チャット画面の見出しとタブ名、単体版の機能名、README の節名に使う。「対話型解説」は機能の内容を説明する語として使える。
- 回答の話者名は単体版で Generative3D、AI 版で Claude のまま。機能名と区別する。

## 改名前の調査記録

- 本体の `main` は `08960f0e`、Eumenes は `256626d1`、Kakudo は `56ba35f`。未コミットの作業も確認した。特に Studio のホーム、解説の保存機能、公開入口の追加が進行中で、GitHub 上の同じコミットだけを見た場合とは内容が違う。
- [GitHub のリポジトリ情報](https://api.github.com/repos/ugnoguchigxp/Generative3D)と接続済みアカウントで公開、既定ブランチ `main`、管理者権限ありを確認した。Pages は無効、Wiki は有効、Homepage と Topics は未設定。About は背景5テーマと three.js の部品を説明している。新名は同じ所有者の検索に出ず、個別照会も 404。手元の同階層にも同名フォルダはなかった。切り替え直前にも空きを再確認した。
- 文書追加前の本体で、旧名の完全一致は **3ファイル・4行**。現役の参照は [AGENTS.md](../../AGENTS.md) の題と [package.json](../../package.json) の `repository`。残る2行は [Kakudo への当時の受け渡し記録](../.archived/logistics-kakudo-models-2026-12-25.md)。この記録は当時の名称を残せる。依頼文の綴りは見つからなかった。
- [当初の構想](../.archived/generative-3d-2026-12-25/README.md)と[再評価](../.archived/generative-3d-review-2026-12-30.md)では、Generative3D は台本の実行、図解、対話型解説を含む。改名前は同じ名前を対話型解説のボタンにも使っていた。シアター、人物、部品図鑑、背景の機能や配置まで変える必要はない。
- 初回調査では Git 管理ファイル、無視対象を除く作業中のテキストと隠しフォルダ、周辺プロジェクトの参照、GitHub のリポジトリ情報を確認した。再調査では生成物と素材、親フォルダ配下のシンボリックリンク、GitHub の設定にも範囲を広げた。

## 本体で変更・確認した場所

| 優先度 | 場所 | 作業と見落としやすい点 |
| --- | --- | --- |
| 必須 | [README.md](../../README.md) | 題を `# Generative3D`、機能の節を `## chat`、目次を `<a href="#chat">chat</a>` にする。初回準備のリンク名と機能一覧も合わせる。Eumenes 本体へのリンクと「Eumenes の背景」は利用先を示すので残す |
| 必須 | [package.json](../../package.json) | `repository` を `github:ugnoguchigxp/Generative3D` にする。`name`、`private: true`、`exports`、`files`、peer 依存は維持。公開リポジトリでも、このパッケージをレジストリへ公開する手順はない |
| 必須 | [AGENTS.md](../../AGENTS.md) | 題を「Generative3D 作業規則」に変更。「共通の決まり」は他リポジトリと共通なので触れない。[既存の Generative3D の規則](../../docs/rules/generative-3d.md)への案内は「chat・台本実行・図解」とすると選びやすい。ファイル名は維持できる |
| 更新 | GitHub の About | “Create 3D films, interactive explanations and reusable scenes with JSON and three.js. Includes the backdrops for Eumenes.” |
| 確認 | [CI](../../.github/workflows/check.yml) | `main` への push と PR が対象。checkout と Bun の準備に外部 Action を使い、旧名の直書きはない。本体に Action 定義、Pages の配信設定、サブモジュールは見つからなかった。改名だけならワークフローの修正は不要 |
| 確認 | [bun.lock](../../bun.lock)・[Web アプリのロックファイル](../../studio/bun.lock) | ルートの workspace 名は各々 `eumenes` と `hono-standard`。いずれも旧リポジトリ名ではない。`repository` の更新に合わせた手編集はせず、依存を変えるときに Bun で生成し差分を確認 |

### ホームと chat の表示変更

| 対象 | 関係するファイル | 確認項目 |
| --- | --- | --- |
| ホームとタブ | [初期 HTML](../../studio/web/index.html)、[ホーム](../../studio/web/src/views/home-view.tsx)、[移動後のタイトル](../../studio/web/src/routes/root-route.tsx)、[初回準備の手引き](../../studio/README.md) | 初期表示、React 描画後、ホームに戻ったときの見出しとタブ名が `Generative3D` になる |
| chat | ホームの `features`、[チャット画面](../../studio/web/src/views/explain-view.tsx)、[単体 HTML の生成元](../../scripts/explain/page.html)、[チャットの表示](../../scripts/explain/chat.ts)、[開き方](../../docs/explain.md) | リンク、見出し、単体版の左上とタブ名を `chat` にそろえ、iframe の `title` は `chat 単体版` とする。話者名と機能名は区別する。単体 HTML は再生成済み |
| 名前を検査する試験 | [main.test.tsx](../../studio/web/src/main.test.tsx)、[previews.test.tsx](../../studio/web/src/views/previews.test.tsx)、[home.spec.ts](../../studio/tests/e2e/home.spec.ts)、[dev.integration.test.ts](../../studio/scripts/dev.integration.test.ts) | 新しい見出し・リンク名・タブ名・再読み込み後の期待値をそろえる。開発サーバーを起動する試験は CI で確認 |

[ルート定義](../../studio/web/src/routes/home-route.tsx)の `/`、`/theater`、`/generative3d`、`/backdrops`、`/people`、`/parts` と、作品・エピソードの URL を維持した。既存のブックマークからも chat が開く。`/assets/explain/index.html#ask`、CSS のリンク指定もそのまま使える。部品の説明文にある「Generative3D の対話型解説」は用途の説明として残せる。画面の改名だけなら検索索引の再作成は不要。

## 配布名を維持する根拠

本体の [scripts/root.ts](../../scripts/root.ts) は、親を順にたどって `package.json` の `name` が `@eumenes/backdrops` の場所を探す。[共通プレーヤーの検査](../../scripts/film/own-player.ts)、[Web アプリのルート探索](../../studio/shared/root.ts)、[開発用ビルド](../../studio/scripts/dev-cache.ts)などがその結果を使う。フォルダ名を `Generative3D` にした一時コピーで、`studio/dist` 配下を想定した探索は正しいルートを返した。同じコピーで `name` まで `generative3d` に変えると、コピーを通り過ぎて親の元リポジトリを選んだ。該当する親もなければ例外になる。

### 配布物を作って比較した結果

`08960f0e` から Eumenes の取り込みと同じ範囲を `git archive` で一時展開し、Bun 1.5.0 の [`bun pm pack`](https://bun.sh/docs/pm/cli/pm#pack) を実行した。2回目はコピー内の `repository` だけを書き換えた。実際の Eumenes にインストールはしていない。

| 条件 | tgz のバイト数 | SHA-256 の先頭12桁 | ファイル数 |
| --- | ---: | --- | ---: |
| 旧 URL | 24,241,211 | `afb9164794d4` | 3,300 |
| 新 URL | 24,241,138 | `c719cce6eebb` | 3,300 |

展開して各ファイルを比較すると、差は `package/package.json` の1件だけ。両方に `flight`、`space`、`submarine`、`train`、`walk` があり、`mont`、`studio/`、`works/`、`models/`、`scripts/` は入らなかった。**URL を変えるだけで次の tgz の名前が変わる。** 実際には README、取り込み時の版、ほかの確定変更も入るため、上の値を次回の期待値に固定しない。

パッケージ自体を将来改名する場合は別の変更計画が要る。[利用例](../../docs/package.md)、[魔法のコード例](../../scripts/spells/page.ts)、[ルート検査](../../studio/shared/root.test.ts)、[開発キャッシュの試験](../../studio/scripts/dev-cache.test.ts)、Eumenes の取り込み時の名前検査、依存・ロック、import、境界試験を同時に扱う。Eumenes の作業ツリーで `@eumenes/backdrops/` を含む JS・TS 系ファイルは試験込みで30本あった。現状の [公開入口](../../package.json)には解説やシアターのアプリ全体は含まれない。プロジェクト名の変更だけで新しい SDK の配布を約束しない。

## Eumenes 側で必要な対応

### 次の取り込みに向けて変更した箇所

[scripts/vendor-backdrops.ts](https://github.com/ugnoguchigxp/eumenes/blob/main/scripts/vendor-backdrops.ts) の `manifest.source` を `https://github.com/ugnoguchigxp/Generative3D` に、既定の探索先を `resolve(root, "../Generative3D")` に変更した。clone 案内もこのフォルダ名を使う。新しく clone するときは新名のフォルダだけを用意すればよい。

[取り込み試験](https://github.com/ugnoguchigxp/eumenes/blob/main/scripts/vendor-backdrops.test.ts)に CLI の試験を追加した。隣に対象がないときの案内と、対象を用意して `--committed` を指定したときの出典 URL、パッケージ名、`dirty: false` を一時環境で検査した。実際の取り込み前には `git rev-parse HEAD` で対象を照合する。

### 現在の背景を守る

| 調査時点 | パッケージ版 | 取り込んだ元のコミット | `dirty` |
| --- | --- | --- | --- |
| Eumenes の [コミット済み manifest](https://github.com/ugnoguchigxp/eumenes/blob/256626d1b2f5f40c29c2134885fa7596a7dfbd7d/vendor/backdrops/manifest.json) | 0.1.2 | `5ab45458` | `false` |
| Eumenes の作業中の manifest | 0.1.6 | `58329245` | `true` |

調査時、Eumenes では `package.json`、`bun.lock`、`vendor/backdrops/` も変更中だった。本体にも README、`package.json`、`src/` に未確定の作業があり、公開入口はコミットの205件から206件に増えていた。**今の状態で取り込みを実行しない。** `--committed` は取り込み元の HEAD を使う指定で、取り込み先の作業中の状態は保護しない。確認中の背景を保つ間は、独立した検証用コピーで試す。

1. 改名のみなら、以前の tgz と、その作成時の出典を記録した manifest を残せる。次の配布は[取り込みの決まり](../../docs/rules/backdrops.md)に従い、区切りでパッチ版だけを上げる。直前まで 0.1.6 なら例は 0.1.7。改名だけを理由に配布日や版を確定しない。
2. 新しい `repository` を含む本体の確定済みコミットを選ぶ。Eumenes 側の確認中の差分を保全できてから、そちらで `bun run vendor:backdrops -- --committed` を使う。旧 tgz の削除も含むコマンドなので、実行先を確認する。
3. スクリプトが更新する `vendor/backdrops/manifest.json`、tgz、`.tgz.sha256`、Eumenes の `package.json` と `bun.lock` を一組で照合する。生成物や `node_modules` は手で直さない。新 URL、`gitSha`、`dirty: false`、版、SHA-256、依存先、three.js の版、5テーマと `mont` の除外を見る。[vendor.test.ts](https://github.com/ugnoguchigxp/eumenes/blob/main/api/application/vendor.test.ts)は出典 URL そのものや CLI の既定パスまでは検査しない。
4. 改名に伴うテーマ名や公開入口の変更は不要。別作業の入口変更を同時に配る場合は、Eumenes の設定・メニューとの整合も[取り込みの決まり](../../docs/rules/backdrops.md)に沿って確認する。

### 参照元の文書とサンプル

| 参照元 | 必要な対応 |
| --- | --- |
| Eumenes の [作業規則](https://github.com/ugnoguchigxp/eumenes/blob/main/AGENTS.md)・[背景の取り込み手順](https://github.com/ugnoguchigxp/eumenes/blob/main/docs/avatar.md) | 作業場所、リンク、手順を更新。旧手順の `bun run check` は本体の scripts にないので `bun run verify <関係する試験ファイル>` に直す。記載の tgz 容量も今回の実測と異なる |
| Eumenes の [README](https://github.com/ugnoguchigxp/eumenes/blob/main/README.md)・[文書索引](https://github.com/ugnoguchigxp/eumenes/blob/main/docs/README.md)・[モデル作成手順](https://github.com/ugnoguchigxp/eumenes/blob/main/models/avatars/README.md)・[設計索引](https://github.com/ugnoguchigxp/eumenes/blob/main/spec/README.md) | 新しいリポジトリ URL と表示名へ。歩幅を合わせる `src/parts/steps.ts` の参照元フォルダも直す。「絵で見る」の `#5つのテーマ` は現在の README にないため、[背景ギャラリー](../../docs/gallery.md)を直接指す |
| Eumenes の過去の設計書 | 当時の発言や旧名は維持。リンクを直す場合、移動済みの設計書9種類のうち `avatar-parts-reuse-2026-12-22.md` は `spec/.todo/`、他の8種類は `spec/.archived/` にある。[歩く人の実装](../../src/parts/walking/walker.ts)は `f9d4ff74` で `src/themes/walk/walker.ts` から移動済み。旧名だけの置換ではこれらのリンクは直らない |
| Kakudo の [フォークリフト作例](https://github.com/ugnoguchigxp/kakudo/tree/main/examples/forklift-visibility) | README、`build-models.cjs` の `SOURCE`、使い方、再生成案内を更新。モデルはローカルの Git から読み、3本の `*-model.js` に埋め込むため再生への即時影響はない。出典をそろえる際は手書きで変えず、記録済みのコミットを指定して生成する。フォークリフト、パレット、棚の3点は `fb88caa6` の GLB とヘッダーの SHA-256 が全て一致した。ライセンスと中身を保持 |
| 音の制作ツールの README | シアターへ録音を渡す説明に旧名が1か所ある。表示の修正で足りる。出力先を引数で指定する手順は変わらない |

## フォルダ移動と保存データ

[開発用の制御処理](../../studio/scripts/dev-control.ts)は、Web アプリの実パスから `bun run apply` の接続先を決める。実行中の移動で接続先が変わるため、最初は新名の相対リンクを使い、サーバーが停止していることを確認してから実体を改名した。サーバーの起動・停止・再起動は行っていない。

| 対象 | 移動時の扱い |
| --- | --- |
| [Web アプリの作品と設定](../../studio/README.md#命令) | 既定の DB は `studio/` 基準で `data/sqlite.db`。`studio/.env`、`studio/data/` は Git 管理外。フォルダごと移す場合は引き継げる。新しく clone しただけでは引き継げない。`DATABASE_URL` 等に旧フォルダの絶対パスがあれば個別に更新。移動前に必要な作品は `db:backup` と `db:verify-backup` で保全する。DB や鍵を Git に追加しない |
| [対話型解説の保存シーン](../../scripts/explain/library.ts) | `--ai` と `--local` の保存先は利用者のアプリデータ領域の `eumenes/explain/scenes.sqlite`。リポジトリ外にあり、改名しても同じ場所を読む。「eumenes」を置換すると既存のシーンが見えなくなる。単体 HTML と `--ask` はこの DB を使わない |
| [ブラウザーの背景キャッシュ](../../src/parts/keeping.ts) | `eumenes-backdrops` を維持。変えると以前のキャッシュを再利用できず、旧名のデータも残る。ブラウザーの保存領域を消す作業は不要 |
| [MCP](../../studio/api/modules/mcp/tools.ts)・[ヘルスチェック](../../studio/api/routes/health.route.ts) | `theater-studio`、`/mcp`、ポート、トークンを維持。[Web アプリの内部パッケージ名](../../studio/package.json)も `@eumenes/theater-studio` のままで表示を変更できる |
| [LARM の接続先](../../scripts/sound/neighbour.ts) | 参照するのは隣の Eumenes 本体。両リポジトリの親を同じに保つ。`EUMENES_DB` などは Eumenes 側の設定なので置換しない |
| [生成物](../../docs/rules/files.md) | 共通プレーヤー、作品データ、部品検索索引、ダウンロード済み素材など Git 管理外の物も引き継ぐ。移動前の `file:` リンク、エディタのワークスペース、Codex の作業ディレクトリ・権限、定期処理や外部ツールの `cwd` は新しい場所に合わせる。作品別プレーヤーの作成や一括掃除は不要 |

## 実施順と完了条件

今回の作業環境と GitHub リポジトリを確認した。他の利用者のクローンや外部サービスが個別に保存しているパスは対象外。

### 1. GitHub と本体の公開名

- [x] 旧名、新名の空き、権限、`git remote -v`、`git status --short --branch`、`git worktree list --porcelain` を確認。改名直前の `main` は `9d03cf6cc946998a079447ecc3abef313ff8ec38`。
- [x] GitHub の既存リポジトリを GitHub CLI から改名し、About を更新。
- [x] このクローンの `origin` を新 URL に変更。以下は HTTPS の場合。SSH のクローンは接続方式を維持する。

```sh
git remote set-url origin https://github.com/ugnoguchigxp/Generative3D.git
git remote -v
git ls-remote origin refs/heads/main
git ls-remote https://github.com/ugnoguchigxp/eumenes_background_theme.git refs/heads/main
```

- [x] 新旧 URL が同じ `main` を返すことを確認。旧 URL の再利用は転送を失うため避ける。GitHub Pages のサイト URL と、改名したリポジトリが提供する Action の呼び出しは自動転送の対象外。調査時点でこの2点に該当する配信は見つからなかった。[GitHub の改名手順と例外](https://docs.github.com/ja/repositories/creating-and-managing-repositories/renaming-a-repository)・[リモート URL の変更](https://docs.github.com/ja/get-started/git-basics/managing-remote-repositories)
- [x] 本体の必須3ファイル、ホームと chat の表示、Eumenes の出典・案内を更新。README から chat、背景、初回準備に直接移れることを確認する。

### 2. 作業フォルダ

- [x] Web アプリと書き込み中のプロセスがないことを確認。移動前に `studio/` で `db:backup` を実行し、Git 管理外に保管した控えを `db:verify-backup` で移動の前後に検査した。サイズと SHA-256 が一致した。
- [x] 新名の仮リンクが旧フォルダを指すことを確認して外し、同じ親の下で実フォルダを上書きなしで改名。移動中に使った旧名のリンクも外した。改名前後でルートの inode が一致し、`pwd -P` と `git rev-parse --show-toplevel` はどちらも末尾が `Generative3D` になった。
- [x] 移動直前と直後のファイル82,834件、子フォルダ5,105件、シンボリックリンク39件の計87,978件を照合した。相対パス、ファイルの識別番号、種類と権限、サイズ、更新時刻、リンク先が全件一致した。Git 管理外の設定、作品、音声も含む。ファイル全件の内容ハッシュを取ったという意味ではない。
- [x] `main` の HEAD、`origin`、未追跡を含む Git の状態と差分を照合し、移動時点の変更25件をそのまま保持した。Eumenes 側から `git -C ../Generative3D rev-parse HEAD` でも同じコミットを確認した。
- [x] `git fsck --connectivity-only --no-dangling` を確認。追加の作業ツリーは、移動前から実体がない `prunable` の登録が1件。履歴と登録を保持し、掃除はしていない。[Git の worktree の扱い](https://git-scm.com/docs/git-worktree)

### フォルダ移動後の再点検

| 調べたもの | 確認したこと |
| --- | --- |
| 旧名の参照 | Git 管理対象21,648件と管理外の出力も含むファイル名・テキスト・バイナリ中の文字列を照合。追跡中の GLB 1,611件、MP3 10,406件、Blender 990件を含む。圧縮された Blender 989件と gzip 3件は展開して照合した。追跡中の旧リポジトリ名は本記録と[過去の引き渡し記録](logistics-kakudo-models-2026-12-25.md)にだけ残る |
| リンク・作業用資料 | 移動で切れた検証用の絶対リンク4件と試写一覧の27件を相対リンクに変更。検証用スクリプト7本、仮想環境と引き継ぎ資料も更新。リンク先が `nowhere` の5件は[壊れたリンクを扱う試験](../../test/sqlite.test.ts)のために残す |
| 部品図鑑 | [確認済みの試作の照合処理](../../studio/shared/making/parts-browser.ts)で元ファイルを確認し、再生成した HTML の差がタイトルと見出しの2か所だけであることを照合してから検査値を更新。配信用の画像1,464点に欠落なし。確認できない HTML は従来どおり実行せず、簡易一覧を表示する |
| 配信用ファイル | `studio/dist-web/` を再生成。2,737ファイルを検索し、旧名が残っていないことを確認。旧ビルドは検証用の場所で保全した。開発用のキャッシュは[変更検出](../../studio/scripts/dev-cache.ts)により次回起動時に作り直される |
| ウェブと単体版 | ホーム、図鑑の検索・再読み込み、chat、人物のブラウザー試験4件と、図鑑・ビルド・ルート探索の試験5件が通過。サーバーは起動していない。chat の単体 HTML 6件を照合。README の見本4枚と、Artifact・Canvas での歯車の回転比も消音の Chromium で確認 |
| GitHub | 旧 URL と新 URL の `main` が一致。`check` が有効。Pages は無効で、Webhook とリリースは各0件。Wiki は設定上有効だが、Wiki 用の Git リポジトリは取得できなかった |
| 判定の範囲 | 過去のログや当時の出力、キャッシュ、配布済みの記録には旧名を残した。実データベースの本文、秘密の設定値、画像中の文字の全件読取、音声の文字起こし、Git の過去の全履歴は対象外 |

### 3. 対象ごとの検査と次回配布

| 変更した範囲 | 確認方法 |
| --- | --- |
| 本体 | `bun run verify test/parts-boundary.test.ts test/kept-files.test.ts`。配布対象は `bun pm pack --dry-run` でも確認。全試験は[共通の決まり](../../AGENTS.md#共通の決まり)の条件に該当するときだけ最後に1回 |
| ホームと chat の表示 | `studio/` で `bun run test web/src/main.test.tsx web/src/views/previews.test.tsx shared/root.test.ts`。続けて `bun run verify:e2e tests/e2e/home.spec.ts`。ホームから chat を開いて戻り、タブ名が `Generative3D` → `chat` → `Generative3D` と変わることを確認。サーバーを起動しない[消音のブラウザー試験](../../studio/playwright.config.ts)を使う |
| 単体版の表示 | `bun scripts/explain.ts` の出力で Artifact と Canvas の両方を確認。表示変更箇所に合わせて `bun run test:browser browser/explain.spec.ts` を実行 |
| Eumenes | 配布の区切りに上記の手順で取り込み、Eumenes で `bun run test:files scripts/vendor-backdrops.test.ts api/application/vendor.test.ts`、`bun run verify -- --domain avatar` を順に実施。描画まで変わる場合は対象の背景と人物を組み合わせたブラウザー試験を追加 |
| Kakudo | 出典を再生成したときだけ、3点のコミット、SHA-256、ライセンス、埋め込みデータを比較。`node --test examples/forklift-visibility/visibility.test.cjs` で照合 |

最後に各リポジトリで次を実行する。過去の記録、移行案、以前の配布物の出典を区別し、**現役の手順や実行コードが旧フォルダを必要としないこと**を完了条件にする。

```sh
rg --hidden -n -i -g '!.git' --max-columns 200 'eumenes?[-_ ]?background[-_ ]?theme|(?:eumenes?|generative(?:3d)?)[ _-]+studio'
rg --no-ignore -ila 'eumenes?[-_ ]?background[-_ ]?theme|(?:eumenes?|generative(?:3d)?)[ _-]+studio' studio/dist-web verification-reports/parts-browser-2026-12-31
git diff --check
```

## 問題が起きたとき

- **GitHub だけ切り替えた段階**では、新 URL の所有者・履歴・権限と `origin` を照合する。表示の問題なら該当する表示と試験を一緒に戻す。公開名まで戻す判断をした場合は、旧名の空きを確認して同じリポジトリを再改名し、各クローンの URL を合わせる。
- **フォルダ移動後**に Web アプリや取り込み元を見失った場合は、書き込みのない状態でフォルダ、Eumenes の探索先、ツールの作業場所を直前の組み合わせに戻す。既存作品が見えないまま初期化しない。
- **再配布後**に失敗した場合は、取り込みスクリプトのインストール失敗時の復旧結果を確認する。必要なら保全した直前の tgz・チェックサム・manifest・依存・ロックを一組で復元して再検査する。今回の作業中の状態と HEAD は異なるため、一括で HEAD に戻さない。

## 改名後の検査記録

| 検査 | 結果 |
| --- | --- |
| 本体 | `bun run verify test/parts-boundary.test.ts test/kept-files.test.ts test/explain.test.ts` が通過。25件全て成功。既存の `film/sling.ts:144` の lint 指摘は今回の差分外として警告扱い |
| Web アプリ | 対象5ファイルの28件、ホーム・chat・プロフィールのブラウザー試験3件が通過。対象コードの整形・lint とアプリの型検査も通過。`main.test.tsx` では React の `act` 警告あり。開発サーバーを起動する試験は未実行 |
| 画面反映 | 稼働中のホームから chat を開いて戻り、タブ名が `Generative3D` → `chat` → `Generative3D` と変わることを消音の Chromium で確認。単体版は `browser/explain.spec.ts` の9件が通過 |
| 背景 | `bun pm pack --dry-run` は3,311ファイル。5テーマを含み `mont` を除外。改名直前の本体と比較し、パッケージ情報の差は `repository` のみ。Eumenes の取り込み試験5件と `avatar` の101件が通過。Eumenes の既存の `tests/browser/timers.spec.ts` の行数警告は対象範囲外 |
| 利用先 | Eumenes からのリンク先28種類を照合。Kakudo の3点は元コミットから再生成し、出典と再生成案内以外のバイトが一致。フォークリフトの試験33件が通過 |
