# モデル・部品を作る

## 合う物が無いときだけ作る

モデルや部品を新しく作るのは、全文検索と埋め込み検索で探しても、値を変えても、足しても、合う物が無いときだけ（利用者の決定、2026-12-30。[作ってよいとき](../../.agents/skills/film-assets/SKILL.md#作ってよいとき)）。先に `bun scripts/search.ts find "<作る物>" "<見せたい働き>"` で部品と模型を探し、`catalog/` に説明文があれば読む（[全文検索と埋め込み検索](../catalog.md#sqlite-で部品を探す)）。値を足せば済む物は、作り足さずにその部品を直す。登録した後は `bun scripts/search.ts near <名前>` で、同じ物が2つ無いか確かめる。

## 形と層

- [film-model](../../.agents/skills/film-model/SKILL.md) に沿って寸法、原点、向き、動く部分を決める。1作品だけで使う形は作品の隣の JSON に書く。太陽系の天体とその模型は[共通モデル](../solar.md)を使う。
- [形の計算](../algorithms.md)は `src/algorithms/` に置く。入口は `作る(値, 種)`。部品・テーマ・three.js を読まない。
- [名前のある物](../things.md)は `src/things/` に置く。`src/algorithms/` と日用品の材料名の型だけを読む。
- [部屋](../rooms.md)は `src/rooms/` に置き、`src/algorithms/`、`src/things/` と材料名の型だけを読む。窓や扉の種類は `src/things/`、様式は `values.ts` に置く。
- [魔法](../spells.md)は `src/spells/` に置き、外の層から読むのは `src/algorithms/`、`src/parts/`、three.js だけ。場所と秒から絵を決め、前のコマを覚えない。小道具と舞台の依存先は[層の表](../play.md#層)に従う。

## 絵の決まり

- 物理的に成り立つ形にする。道が渡る物は人が本当に歩ける形にし、曲がった吊り橋や尖った飛び石を避ける。
- 原色に近い色を避け、灰色を4割ほど混ぜた落ち着いた色にする。絵は WebP にする。
- 見た目に影響しなければ頂点を減らす。目で見て分からない差は許す。小物の完成 GLB は圧縮後 **1点 50 KB（50,000 バイト）以下**。上限内でも[軽量化を試し](../../.agents/skills/film-model/SKILL.md#小物の仕上げ)、前後の絵を比べて見た目と動きを保てる範囲でできるだけ軽くする。

## Blender と GLB

- **Blender はこの Mac で同時に2つまで**。他の作業者やサブエージェントも含める。[workshop.ts](../../scripts/workshop.ts) か [blender.ts](../../scripts/blender.ts) を通し、直接起動しない。最終の `.blend` は `scripts/<作り元>/` 直下に1モデル1つ。途中の版や焼き込み画像は[確認用の置き場所](files.md#作業中の物)に出す。
- 形や元モデルを変えたら GLB を作り直す。`models/<作り元>/` には[生成スクリプトの検査](../things.md#glb)に通った完成 GLB だけを置く。手で写さない。確認写真や、値から組む街区・部屋などの場面は入れない。
- `models/things/` だけはウェブ用の圧縮版で、読み手に meshopt が要る。ほかは汎用の GLB にする。模様を焼いた物は `town/`・`steamtown/`・`ringtown/`・`craft/`・`hangar/`、レシピは `recipes/`、Kakudo の物流画面用は `logistics/` に置く。
- `models/` の完成 GLB は git に載せる。Eumenes には配らず、テーマや部品から読まない。映像の素材としては `bun run film catalog` で探せる。画面が直接読む素材は[完成素材の表](files.md#完成素材)に従う。

## 説明文と検索索引

1. 形、値、動きなどを変えたら `bun scripts/notes.ts` で対象を拾う。[film-describe](../../.agents/skills/film-describe/SKILL.md) と[モデル更新の手順](../catalog.md#モデルを更新したとき)に沿って変更後の絵と説明文を照合し、本文・例・確かめた版を直す。共通部品を使う物は △ が出なくても調べる。
2. 完成した説明文1件なら `bun scripts/notes/register.ts catalog/props/mug.md` のパスを替える。複数なら `bun scripts/notes/fill.ts`、説明文のない部品や改名・削除も含むなら `bun scripts/search.ts index` で全文索引と埋め込みを更新する。
3. **「未変換 0件」は更新対象の件数。** [全文検索とベクトル検索](../catalog.md#更新後の検索と検査)で対象が見つかるか確かめる。ベクトル検索は索引全体の変換が必要。ほかの部品に未変換の文があれば `bun scripts/search.ts index` で補ってから再検索する。LARM が使えなければサーバーを起動せず、未完の範囲と再開コマンドを報告する。
