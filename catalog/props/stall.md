# 市場の屋台（布の屋根と、木箱を載せた売り台）

四本の細い木の柱に生成りの布の屋根を張り、手前へ下がる。その下の木の売り台に浅い木箱が四つ並び、
茶色の丸い品物が入る。屋根の高さは2.4 m。品物は先のとがった簡素な粒。

- 使える所: JSON の台本
- 別名: 屋台、露店、出店、売店、市場の店、マルシェ、青空市場、八百屋の店先、物売りの台、テントの店、market stall、booth、vendor stand
- 向く: 市場の通りに屋台を一つ置き、そばの人と、品の並ぶ台を見せる画
- 向かない: 台の品物を手に取る場面（品は屋台の一部）。祭りの広場ごと欲しいときは `stages/festival-square`
- 置き方: `stages/stone-square` の `square` に置き、人は `meeting`。売り台の正面が見る側を向く。売る人は屋台の横に立たせる
- 値: `wide`（1.4〜3.2 m）、`high`（屋根の高さ、2〜2.9 m）。`crates` を `without` にすると木箱の無い台になる
- 撮り方: 全身かひざから上の寄りを屋台に向けると、屋根から台まで入る

広場の屋台を、そばの人と見せる台本。このまま動く。

```json
{ "format": 2, "title": "市場の屋台", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "stall", "name": "屋台", "prop": "stall"}],
  "scenes": [{ "id": "s1", "title": "市場の屋台", "stage": "stone-square", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "meeting", "stall": "square"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "stall", "size": "whole", "with": "ann"}, {"id": "e2", "do": "say", "who": "ann", "text": "市場の屋台です。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "stall", "size": "knees"}, {"id": "e4", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-a07201 -->
