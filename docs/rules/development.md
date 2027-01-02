# コードの変更と検査

## 設計を変えるとき

大きな設計や既存の設計を変える改修は、先に `spec/.todo/` に日付付きの名前で書き、[設計書一覧](../../spec/README.md#残っている物)の「残っている物」に1行足す。合意を得てから作る。完了後は `spec/.archived/` へ移し、一覧の行も「済んだ物」へ移す。実装済み、検証済み、計画を区別し、`docs/` には今の動作だけを書く。

## 境界

- **`src/` のコード**　Eumenes に配るのは、会話の背景が読む物だけ。範囲は [package.json](../../package.json) の `files` に並べ、背景が新しい部品を読んだら足す。`src/` には Eumenes の会話、感情、声、設定、会話の人物の GLB や、React、Hono、外部サービスの API 接続、データベースを持ち込まない。外部ライブラリは three.js と、`src/play/` の Zod だけ。各層の依存制限は[層の検査](../../test/parts-boundary.test.ts)を守る。`src/` から制作側を読まない。
- **制作・検索用の処理**　`scripts/` からは録音や埋め込みに LARM の API を使える。部品検索の SQLite は作り直せる[ローカル索引](../catalog.md#sqlite-で部品を探す)として `verification-reports/` に置く。これらを配布物や再生時の依存に含めない。
- **Web アプリ**　React、Hono、Web アプリの API・設定・データベースは `studio/` 内に閉じる。外から `studio/` を読まず、Eumenes にも配らない。新作の制作経路から独立させる。作業時は [Web アプリの規則と検査](../../studio/README.md#決まり)に従う。

## SQLite の読み書き

- 読み書きとも [SQLite の共通部品](../../scripts/sqlite/index.ts)を通し、コマンドや画面ごとに `new Database` を増やさない。部品検索は[検索コマンド](../../scripts/search.ts)と[索引更新](../../scripts/notes/fill.ts)、シーンは[保存処理](../../scripts/explain/library.ts)、Web アプリは [DB クライアント](../../studio/api/db/client.ts)の `read` と `write.execute` を使う。
- 初期化や移行を含め、1ファイルに書き込むプロセスは同時に1つにする。すぐ取得するなら `using writer = openWriter(file)`、順番を待つなら `using writer = await waitForWriter(file)` を使う。接続が閉じるまで OS が排他する。`.owner.lock` は残しておく。プロセス内のキューや `busy_timeout` だけでは別プロセスの書き込みを防げない。
- 読むだけなら `using db = openReader(file)` で読み取り専用の接続を開き、DB や表を作らない。同じ時点の値が必要な SELECT は `readSnapshot(db, ...)` にまとめる。外部通信や入力待ちはトランザクションの外で済ませる。
- 排他や接続を変えたら、一時 DB と別プロセスで、二重取得の防止、異常終了後の再取得、読み取り専用接続での更新拒否を確かめる。利用者の DB を試験に使わない。

## 変更と検査

- 不要になったコードは消す。整形、lint、試験、型検査、ビルドは Bun の機能を使い、同じことをする道具を足さない。
- 最後に `bun run verify <関係する試験ファイル>` を通す。整形、lint、型、未使用コード、作品の形式、指定した試験を確認する。`bun run verify:all` は、区切りのあるバージョンアップのときか、明示的に依頼されたときに、最後に1回、背景で実行する。検査の詳細出力は失敗だけにする。
- 自分が触っていないファイルが原因の失敗は直さず、3度の上限にも数えない。何が落ちたかを報告して先へ進む。
- ブラウザー試験は変更した部品・テーマのファイルだけを対象にする。画面なしのブラウザーは消音にする。
- [試験の起動](../../scripts/tests.ts)を通す。この Mac では全試験・12ファイルを超える試験・ブラウザー試験を合わせて同時に1つまで。起動方法を問わず[同時に試験するファイル](../../test/watched.ts)は6つまで。[実行数の制限](../../spec/.archived/test-load-2026-12-27.md)を外したり迂回したりしない。
- `verify`・`lint`・`fmt`・`test` の Bun プロセスを残さない。起動元と一緒に子を終了する [noOrphans](../../bunfig.toml) と、10分を超えた試験を止める `test/watched.ts` を維持する。
