---
name: film-model
description: 小物のモデルを作る・更新する・軽量化する、形や関節を自作する、GLB や画像、Worker を作品に持ち込むときに使う。更新後の説明文と検索索引の手入れも含む。
---

# 素材を作って読み込む

## 合う物が無いときだけ作る

`bun scripts/search.ts find "<作る物>" "<見せたい働き>"` で、同じ物や、値を変えれば足りる物が無いか確かめる（[選び方](../film-assets/SKILL.md#いまある部品から選ぶ)）。近い物があれば、値を変える、値を1つ足す、の順に試す。それでも足りないときだけ新しく作り、引いた句と、近い物が合わない理由を制作メモに書く（[作ってよいとき](../film-assets/SKILL.md#作ってよいとき)）。

## 形を決める

`docs/algorithms.md` の回転体・掃引と `src/things/chest.ts` の可動部を確認する。作品固有の形は作品の隣の JSON に書ける。寸法、原点、正面、蝶番と持ち手を決め、単色の光で裏面と法線を確かめる。GLB の検査は `scripts/look.ts` と `scripts/models/check.ts` にある。Blender は[モデル作成の決まり](../../../docs/rules/models.md#blender-と-glb)の入口を通し、この Mac 全体で同時に2つまでにする。

## 小物の仕上げ

小物の完成 GLB は圧縮後 **1点 50 KB（50,000 バイト）以下**。上限に収まっていても、作った後に見た目を保てる範囲でできるだけ軽くする。

1. まず必要な形と動きを作る。[物の関数](../../../docs/things.md#glb)なら `bun scripts/thing.ts <名前>` で書き出す。次の書き出しで上書きする前に、比較用の GLB を `verification-reports/models/` に残す。
2. 重複する形の共有、どの姿勢でも隠れる面の除去、曲面の分割数の調整を試す。作り元を直して書き出し直す。
3. `bun scripts/look.ts <変更前.glb> <変更後.glb>` で前後のバイト数と同じ向きの絵を比べる。本番で最も寄る画角や、ふたを閉じた姿と開いた姿でも確かめる。輪郭、陰影、細部の読みやすさ、動きに差が見えた変更は戻す。見分けがつかない中で最も軽い版を採用し、前後のバイト数を記録する。

## モデルを更新したとき

1. [モデル更新の手順](../../../docs/catalog.md#モデルを更新したとき)に沿って、完成したモデルで `bun scripts/notes.ts` を実行する。今回の変更で △ が出た物と、変えた共通部品を使う物を拾う。台本に未登録の模型でも、説明文があれば見直す。
2. [film-describe](../film-describe/SKILL.md) で変更後の絵と例を確かめ、説明文を作成・修正する。「確かめた版」は照合後に替える。
3. 同スキルの手順6で SQLite の全文索引と埋め込みも更新する。1件なら `bun scripts/notes/register.ts catalog/props/mug.md` のパスを替え、複数なら `bun scripts/notes/fill.ts`、説明文のない部品や改名・削除も含むなら `bun scripts/search.ts index` を使う。登録の最後に出る「よく似た部品」に同じ物があれば、1つにまとめるか、説明文の「近い物」で選び分けを書く。対象の未変換が0件になったら、[全文とベクトルの両方](../../../docs/catalog.md#更新後の検索と検査)で探す。ほかの部品に未変換の文があれば、全体を補完してからベクトル検索する。

## 作品への読み込み

ファイルは隣に置き、作品の JSON では `{ "$asset": "./scene.glb" }`、共通の部品（`film/`・`src/`）では `new URL("./scene.glb", import.meta.url)` のように、文字列をそのまま書いて参照する。`film/people.ts` がバイナリの例。依存を組み立てる関数は `scripts/film/neighbours.ts`。`validate` で読み込み、`frame` で実際の向き、寸法、表面を確認する。`models/things/` の GLB は meshopt で詰めてあるので、`GLTFLoader` に `setMeshoptDecoder` で `MeshoptDecoder` を渡す（関数から直接作るなら要らない）。出所と配布可否を確認し、未知の添付スクリプトを実行しない。
