# Eumenes 向けの会話背景

背景はこのリポジトリで作る。[テーマの見え方](../themes.md)と[部品の使い方](../avatar-parts.md)を参照する。Eumenes の作業メモリーはここでは読まれない。

## テーマと場所

- 部品はテーマを読まない。テーマ同士も読まない。テーマと台本を演じる層（`src/play/`、`src/player/`、`src/stages/`、`src/props/`）も互いに読まない。[依存の検査](../../test/parts-boundary.test.ts)を守る。
- 散歩と車窓が通る[場所](../places.md)は `src/places/` で作って描く。目の位置・向き・時刻・光を受け取り、テーマも道の進み方も知らない。`places/<名前>` 同士は読まない。テーマは場所と進み方を合わせ、`src/stages/` は場所から舞台を切り出す。
- 背景は無音。会話、感情、声、人物とそのシェーダー、光のリボン、メニュー、設定とそれらの設計書は Eumenes 側に置く。会話の人物の GLB も持ち込まない。
- シェーダー「標準」で Full HD・毎秒24コマを満たせば、速度のための軽量化はそこで終える。色や形は[絵の決まり](models.md#絵の決まり)に合わせる。部品を変えるときは[説明文と索引](models.md#説明文と検索索引)も見直す。
- 車、通行人、人混みはテーマに入れない。川の船はよい。`src/people/` でモブの人物を作ってよい。特定のテーマに置く例外はそのつど決める。

## Eumenes に取り込むとき

- 背景は2026-12-24に Eumenes の `packages/backdrops/` から移った。元の場所は作り直さず、`vendor/backdrops/` や `node_modules/` の中身を直接直さない。移行前の経緯は Eumenes の `git log -- packages/backdrops`、最後の形は `e519b301`。[旧設計書の読み替え](../../spec/README.md#前からの設計書の読み替え)。
- Eumenes 側ではそちらの `AGENTS.md` に従う。選択肢や `exports` を変えるときは Eumenes の `api/domains/settings/contracts/avatar-themes.ts` とメニューも一緒に変える。版は区切りで取り込むときに最後の桁だけ上げる。
- **モンサンミッシェル**（`src/themes/mont`）と、散歩の欧州・イスラム圏・中国の街は Eumenes に入れない（利用者の決定。町の部品と確認ページはこのリポジトリに残す）。[package.json](../../package.json) の `files` で除外し、Eumenes の `api/application/vendor.test.ts` でも確認する。メニューや設定にも足さない。
- 人物・メニューと合わせる `tests/browser/avatar-*`（`ribbons`、`flight`、`vision`、`space-timing` など）は Eumenes にある。未コミットの変更も取り込んで確認できる。Eumenes にコミットできるのはここでコミット済みの物を取り込んだ場合だけ。
