# Eumenes へ配る範囲を、会話背景に要る物だけにする

2026-12-31　**実装済み**（数値は同日の作業ツリーで実測）

## 依頼

利用者の言葉：「Eumenes への連携部分が当初メインでしたが、その後の発展で母屋が入れ替わりました。Eumenes への連携は Eumenes の背景にある物だけとしたいです。tarball の範囲とかを限定出来ますか？」

設計を見せた後の決定：

- 「散歩元あったものだけでいいかな。中国、イスラム、欧州ははずしてください。」
- 「eumenes では極力アルゴリズム、パラメトリックな背景だけで行きたいです。8mb ぐらいにしたい」

## 変える前の状態

- `package.json` の `files` は `src` 全体（`mont` だけ除く）。シアター、小道具、chat、日用品まで配っている。
- `exports` は208件。うち Eumenes が読むのは23件。残りは、このリポジトリの内側で日用品・アルゴリズム・魔法の台帳として使っている。
- Eumenes の取り込みは `package.json` と `files` の範囲に未コミットの変更があると `dirty` になる。背景と関係ないシアターや日用品の作業でも `dirty` になり、Eumenes にコミットできない。

| | 変える前 | 変えた後 |
| --- | --- | --- |
| ファイル数 | 3,339（`src`） | 1,505（全体） |
| 展開後 | 49.4 MB（`src`） | 12.2 MB（全体） |
| tarball | 24.3 MB | 5.1 MB |

範囲は、Eumenes が読む入口から、型の import、`new URL` の素材、Worker まで含めて依存をたどって求めた。行き先の無い参照と、たどれない書き方は0件。

## 変えた内容

1. **`files`**　`src` をやめ、要る117か所を並べる。テーマ5つと、それが読む部品・アルゴリズム・場所、`src/testing.ts`。ふつうはフォルダー単位で、背景に使わない物が多く混じるフォルダーだけファイル単位にする。`src/play`・`player`・`stages`・`props`・`explain`・`things`・`rooms`・`spells` は1つも入らない。新しい層やフォルダーは、書き足さない限り配られない。
2. **`exports`**　次の23件だけにする。
   - `themes/`：`space`、`train`、`submarine`、`walk`、`flight`（`*` をやめて名前で書く）
   - `parts/`：`backdrop-gl`、`climate/choice`、`compile-ahead`、`corrosion/kinds`、`corrosion/three`、`elements/glsl`、`elements/kinds`、`making`、`pixels`、`post`、`vision/` の `boards`・`fire`・`kinds`・`metal`・`patterns`・`three`
   - `testing`、`testing/files`
3. **内側の台帳**　`exports` の代わりに `src/things`・`src/algorithms`・`src/spells` のフォルダーを直接読む。対象は `scripts/things/all.ts`、`scripts/film/catalog.ts`、`studio/shared/making/parts-browser.ts` と試験3本（`things`・`algorithms`・`spells`）。日用品や魔法を足すときの `exports` への登録は不要になる。
4. **検査**　`test/parts-boundary.test.ts` で、`exports` から依存をたどった範囲と `files` が一致することを確かめる。足りなくても、余っていても落とす。
5. **任意の依存 `zod`**　使うのは `src/play/` だけなので、`peerDependencies` から外す（`devDependencies` には残す）。
6. **散歩のロケーション**　欧州、イスラム圏の街、中国の街をテーマ `walk` から外す。町を作る計算と部品、確認ページ、シアターの舞台は残す。江戸は外す指定に無く、町並みを計算で作り、増える量も約0.06 MB なので残す。
7. **Eumenes**　設定とメニューから3つを外す。3つを選んでいた設定は「自然」として読み、都市ごとの選択（`walkEuropeArea`・`walkMedinaArea`・`walkChinaArea`）は読むときに捨てる。`api/application/vendor.test.ts` で、中身が5テーマだけで 8 MB 未満であることを確かめる。
8. **文書**　`docs/package.md`、`docs/rules/backdrops.md`、`docs/rules/development.md`、README を新しい範囲に直す。`docs/` の使用例にある `@eumenes/backdrops/things/…` などは、リポジトリ内の相対パスに変える。

## 変えない物

- 残した背景の見た目、動き、設定。
- パッケージ名 `@eumenes/backdrops`。Eumenes の import と取り込みスクリプト、このリポジトリの場所を探す処理が使っている。
- Eumenes の `scripts/vendor-backdrops.ts`。`files` を読んで詰めるので、そのまま使える。

## ほかの計画との関係

[パラメトリック演者を src/ 層へ移す計画](../.todo/people-to-src-2026-12-31.md)が必須としている `!src/people`・`!src/acting`・`!src/crowd` の追加は、`files` が要る物だけの一覧になるので不要になる。

## Eumenes にコミットするとき

取り込んだ tarball は、このリポジトリが未コミットの間は `dirty` になり、Eumenes の `vendor.test.ts` が止める。ここをコミットした後に、Eumenes で `bun run vendor:backdrops` をもう一度走らせる。
