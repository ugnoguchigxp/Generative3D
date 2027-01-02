---
name: film-acting
description: 芝居、目線、表情、受け渡し、足の接地や座り方を調べ、人物の動きを直すときに使う。
---

# 芝居の崩れる瞬間を絞る

`bun run film contact examples/film/train/main.json --at 5,5.9,6.8,7.5,9` で視線が動く前から笑うまでを見る。`bun run film inspect examples/film/train/main.json --at 7.5 --json` の `images[].state` にある指定と投影結果を分けて読む。

演技を決めるときは、`bun scripts/search.ts find "手を振って別れる" "ペンで手紙を書く"` のように、することを1つずつ引く。「動き」に出た `gesture/wave` などをそのまま使い、書く・渡す・座るを手の位置から作り直さない。新しい動きを作るのは、[どれも合わないとき](../film-assets/SKILL.md#作ってよいとき)だけ。

`film/cast.ts` の `pose` は `src/play/scene.ts` の PersonNow と舞台上の目標点を受け取る。演技を新しく実装するときは film-animation と `src/acting/act.ts` で更新順を調べる。次の資料は問題がある箇所だけ開く。

- [目と首、目標点の座標系](references/gaze.md)
- [手渡しの直前と直後](references/handoff.md)
- [座面・床・つま先](references/seating.md)
