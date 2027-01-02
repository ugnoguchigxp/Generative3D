# chat・台本実行・図解

依頼に関係する節だけを使う。シアターの台本や映像そのものを作るときは[エピソード制作](episodes.md)に従う。

## ホームの chat

- ホームの [chat](../../studio/README.md) は、場面や物の依頼を[台本を書く処理](../../scripts/write/round.ts)に渡し、共通の試写で見せる。[既存の実験で計算できる定型の質問](../../scripts/explain/lesson-request.ts)は「仕組みの実験」へ渡す。場面で使う小道具は台本の[登録](../play.md#約束)へ足す。
- 出来の悪い場面が見つかっても、その場面や場所の専用処理は足さない。[探す・組み立てる・撮る・めり込みを見る](../play.md#llm-に書かせる)の、足りない段を直す。使っていない頼みでも測り直す。
- **chat で作った物は、アプリの SQLite に保存する。リポジトリには書き出さない**（利用者の決定、2026-12-31）。git に出る差分を増やさないため。作った声は、git に載せない `studio/data/voices/` に置く。動画は、利用者が「動画に書き出す」を押したときだけ作る。

## 質問に合わせて動く解説

- [対話型解説](../explain.md)は会話の横の Artifact と回答内の Canvas で同じ模型を操作する。サーバーを起動しない。`bun scripts/explain.ts` でオフライン版を作り、分割読み込みは `--local` で確認できる。AI 版の接続と制約は[開き方](../explain.md#開き方)を参照する。
- AI からは操作の提案を JSON で受け取る。[形式・値・対象・版を検査](../explain.md#json-と実行の境界)してから TypeScript で計算・描画する。失敗したら今の条件を保つ。比較、取り消し、表示の切り替えで状態が意図どおりか確かめる。
- `src/explain/core/` は共通の検査と状態、`models/` は題材別の計算、`views/` は時刻指定の描画を担当する。計算はほかの模型、画面、通信、実時間、乱数に依存させない。[登録表](../../src/explain/registry.ts)で計算と描画を組み合わせる。質問の解釈、AI 接続と操作画面は `scripts/explain/` に置く。
- 自由な質問に対応する部品を増やす場合は[候補と型](../../src/explain/core/catalog.ts)、[検索](../../scripts/explain/discovery.ts)、[描画の入口](../../scripts/explain/space/render.ts)を確認する。この「仕組みの実験」では、登録した操作と素材だけを使う。登録の版、対応範囲、表示、取得対象、例外を試験する。
- 検査は変更箇所に応じて [explain](../../test/explain.test.ts)、[discovery](../../test/explain-discovery.test.ts)、[層の検査](../../test/parts-boundary.test.ts)を選ぶ。

## chat がその場で作る模型

- 質問ごとに AI が計算と描く物の一覧を書き、[再生側](../../scripts/made/player.ts)が描く。[約束と検査](../made.md)に従う。
- AI の書いたプログラムは[枠](../../scripts/made/cage.ts)の中だけで動かす。サーバーと Bun（束ねる処理も含む）には読ませない。枠の決まり（CSP と sandbox）を緩めない。
- 描ける物は足すだけにする。今ある物の意味を変えるときは、再生側の版（`player`）を上げて古い版を残す。
- 作った模型はアプリの SQLite にだけ残す。1つの質問のために、用意済みの物や例外を足さない。
- 検査は [made](../../test/made.test.ts)、[API](../../studio/api/routes/made.route.test.ts)、[進行役](../../studio/web/src/domains/made/maker.test.ts)、[枠を含む通し](../../studio/tests/e2e/made.spec.ts)を選ぶ。

## JSON 台本を演じる仕組み

- [台本の約束](../play.md#約束)に従って、登録済みの舞台・人物・小道具を使う。台本を検査し、同じ時刻なら停止・シーク・再開のどれでも同じ絵になるようにする。
- 台本の人を「○○に変えて」と頼まれたら、[人物の登録](people.md)から引き、`bun scripts/cast.ts swap <作品> <役の人> <替える人>` で写しを作って見せる。登録の無い人は、似た人で代えずに作る。
- [層の表](../play.md#層)に従う。`src/play/` は台本の形・検査と計算、`src/player/` は再生と描画、`src/stages/` は舞台、`src/props/` は小道具を担当する。これらとテーマは互いに読まない。物や舞台自体を作るときは[モデルの決まり](models.md)を使う。
- 舞台、時代の衣装、群衆、大きな小道具や動きを足したら、[部品の表](../theater-parts.md#足すとき)に1行足す。足さないと、使わない作品にも読み込まれる。

## プレゼンテーション用の図解

[図解の使い方](../diagram.md)に従い、入力値から工程表、矢羽根、三角形、フロー図を Canvas に描く。日程計算や分岐条件の評価は描画に持ち込まない。[作例](../../test/diagram-samples.ts)と[図解の試験](../../test/diagram.test.ts)で確かめる。
