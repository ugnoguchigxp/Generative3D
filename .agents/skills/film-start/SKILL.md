---
name: film-start
description: 新しい3D映像を JSON で作り始めるとき、既存の作品を引き継いで最初の1枚を確かめるときに使う。
---

# 最初のカットを撮る

**再生画面は全作品で一つ。** [再生の決まり](../../../docs/rules/episodes.md#試写と完成)に従い、作品別の HTML やプレーヤーは作らない。試写と引き渡しには、共通プレーヤーの作品リンクを使う。

**作品は JSON で作る**（利用者の決定、2026-12-30）。作り始める前に [JSON の書き方](../../../docs/film-json.md)を開く。作品だけの形、芝居、カット、時刻表、声の行、音の一覧まで、全部を `works/<作品名>/*.json` に書く。

- 共通の部品（`film/`、`src/`、`scripts/`）は、JSON の `needs` で読み、名前で呼ぶ。部品の説明にあるコードの例は、`import` を `needs` に、呼び出しを `do` に置き換えて使う。
- 形や動きは、まず `bun scripts/search.ts find "砂浜" "手紙を渡す"` のように要る物をまとめて引き、いまある部品から選ぶ（[選び方](../film-assets/SKILL.md#いまある部品から選ぶ)）。作るのは、[どれも合わないとき](../film-assets/SKILL.md#作ってよいとき)だけ。
- 作品で新しく作るか取り込んだ独立した模型は `works/<作品名>/models/` に置く。同じ名前の `catalog/works/<作品名>/models/<模型名>.md` を書き、[film-describe](../film-describe/SKILL.md) で全文索引と埋め込みを更新し、検索結果を制作記録に残してから完成とする。`film page` は説明文と、作業環境にある索引への反映を検査する。制作途中の絵は `frame` と `contact` で確認できる。
- JSON で書けない、書くと長すぎる、と思ったときも、同じように共通の部品を探す。ほかの作品でも使える物なら `film/` に足す。書き方そのものに足りない所があれば、利用者に伝える。
- 前からある作品も原本は JSON で、直しも JSON で行う。声と音の直し方だけ、[前からの36作](../../../docs/film-json.md#前からの36作の声と音)は違う。

シアターのエピソードを作るときは、改稿や制作再開も含め、先に [film-drama](../film-drama/SKILL.md) を開いて演出を決める。そこから来た場合はこのまま進む。

**シアターのエピソード。** 本編は、原本をそろえ、共通プレーヤーで音付きの作品を開き、film-drama の手順で転機の前後を試写して仕上げる。制作・試写・検査では MP4 を生成しない。`film preview` と `film render` は使わず、`frame`、`contact`、共通プレーヤーの再生とシークで確かめる。MP4 は、共通の再生画面の「動画出力」を押したときにだけ作る。最後の声は本編の結びにし、出典と補った内容は作品ごとの字幕だけで示す。[制作の手引き](../../../docs/film.md#シアターのエピソード)に従う。

**独自のプレーヤーを持たせない。** 再生には、全エピソード共通の[画面](../../../scripts/play/page.html)と[操作部](../../../scripts/play/controls.ts)を使う（利用者の決定、2026-12-27）。作品用の `player.ts`、再生画面の HTML、再生・シーク・音・動画出力のボタンを作らない。前の作品や外の見本から写すこともしない。作品が渡すのは、`works/<作品名>/episode.json` に書く題名と場面の一覧だけ。`bun run film page works/<作品名>/main.json` で作品データを更新し、表示されたリンクで共通プレーヤーを開く。足りない機能や不具合は、作品の側で補わず、共通の物を直して全作に効かせる。

声は、台本が固まったら最初に [収録のキュー](../film-sound/SKILL.md) に渡し、待つ間に絵を作る。

人が映る新作は、最初のカットを作る前に [film-cast](../film-cast/SKILL.md) で配役を作り、顔と髪を過去作と見比べる。

## エピソード以外の映像

リポジトリの根で `bun run film guide` を実行し、Chromium と動画用の道具を確認する。依存が無い環境では `bun install --frozen-lockfile`、ブラウザーが無ければ `bun x playwright install chromium` を使う。静止画には FFmpeg は要らない。

1. 新作は `works/<作品名>/main.json` に置く。既存の入口があれば原本と前の報告を読む。空の作品なら `examples/film/cup/main.json` を写し、`needs` のパスの先頭を `../../../` から `../../` に直す。`film` に書く項目は `film/types.ts` の `Film`。
2. `bun run film validate examples/film/cup/main.json` の引数を原本に替えて実行する。`bun run film frame examples/film/cup/main.json --at 1.5` で WebP を開く。
3. 画角か注視点を1つ変え、同じ秒を撮る。`bun run film contact examples/film/cup/main.json --at 0,1.5 --last` で全体を見て、`--at 1,1.1,1.2,1.3` のように細かく並べて動きを見る。
4. 変更した原本、確かめた絵、残る問題を返す。MP4 は、利用者に動画を頼まれたときだけ [film-render](../film-render/SKILL.md) で作る。出力先は実行ごとに変わる。素材探しは film-assets、動きの実装は film-animation、失敗は film-debug を開く。
