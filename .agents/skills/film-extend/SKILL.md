---
name: film-extend
description: 新技法を作品内で試す、複数作品から使う関数に移す、描画や書き出しの基盤を直すときに使う。
---

# 作品の中で試してから共有する

**再生画面は全作品で一つ。** [再生の決まり](../../../docs/rules/episodes.md#試写と完成)に従い、作品別の HTML やプレーヤーは作らない。試写と引き渡しには、共通プレーヤーの作品リンクを使う。

同じ働きの部品が無いか、`bun scripts/search.ts find "<させたいこと>"` で先に確かめる。[どれも合わないとき](../film-assets/SKILL.md#作ってよいとき)だけ、初回は作品の隣の [JSON](../../../docs/film-json.md) に、部品として実装する（手本は、窓の反射の `examples/film/train/reflection.json`）。二つの使い方で同じ入力・出力を確認したら、作品から切り離した共通の部品にして、ブラウザー側は `film/`、Bun の読み書きは `scripts/film/` の TypeScript に分ける。`src/` の配布範囲を保つ。変更対象と設計の合意条件は AGENTS.md を確認する。

`test/film-animation.test.ts` と同様に端点と再現性を調べ、`bun run test:browser browser/film.spec.ts` で途中のコマ、音と再出力を検査する。新しい入口は tsconfig.json と knip.json から検査できるようにする（JSON の作品が使う名前は `scripts/deadcode.ts` が数える）。動く最小例（新しい物は `examples/film/<名前>/main.json`）と該当する手引きも更新する。

**独自のプレーヤーを持たせない。** 再生には、全エピソード共通の[画面](../../../scripts/play/page.html)と[操作部](../../../scripts/play/controls.ts)を使う（利用者の決定、2026-12-27）。作品用の `player.ts`、再生画面の HTML、再生・シーク・音・動画出力のボタンを作らない。前の作品や外の見本から写すこともしない。再生画面だけは、作品の中で試さず、初めから共通の物を直す。画面や操作部を直したら `bun run film page` で共通の入口を更新し、`bun run test:browser browser/film-player.spec.ts browser/play.spec.ts` を通す。
