# 皿（空の平皿。高くすると鉢）

平らな縁が付いた丸い器で、中がくぼむ。直径は約24 cm。初めの磁器は、部屋では白っぽい灰色、屋外では青みがかって見える。
人が両手で縁を持って運ぶ。中には何も入っていない。簡素な絵柄で、時代は選ばない。

- 使える所: JSON の台本
- 別名: 皿、平皿、深皿、鉢、椀、器、食器、陶器、磁器、漆器、食卓、台所、皿洗い、plate、dish、dishes、bowl、北欧神話の宴、木の大皿、木皿、木製の皿、木鉢、platter
- 向く: 食卓の配膳で皿を運んで置く場面。川の洗い場で皿を洗う場面
- 向かない: 料理を盛る、食べる場面（中は空のまま）。飲み物や汁の入る器は `props/table-vessel`
- 置き方: `stages/room`（幅8・奥行き7）で人を `behind-table` に立たせ、初めから持たせる。置くと目の前の机に載る
- 置き方: 洗うなら `stages/river-bank` で、人も皿も `washing-place`
- 撮り方: 持つ、置くは人を狙う膝上。置いた後は皿を狙い、高く（`above`）胸までの寄りで丸い形が出る
- 撮り方: 置くときは顔が下を向く。台詞は、かがむ前に言わせる
- 注意: 洗っても見た目は変わらない
- 形: 木製の大皿は `wide` を0.32、`stuff` を明るい `oak` か濃い `walnut` にする

値 `high`（0.014〜0.11）は縁の高さで、0.11 は丸い鉢になる。値 `wide`（0.08〜0.32）は直径。値 `rim`（0〜0.4）は平らな縁の幅。
値 `stuff` は色で、`porcelain`、`stoneware`、`enamel` は灰色の濃さが少し違い、`lacquer` は黒に近い茶色。値 `uneven` は手作りのゆがみで、遠目には分からないほど小さい。

女が皿を机に置く台本。このまま動く。

```json
{ "format": 2, "title": "皿を机に置く", "seed": 1,
  "stages": {"heya":{"name":"部屋","like":"room","values":{"wide":8,"deep":7}}},
  "cast": [{"id":"ann","name":"アン","person":{"seed":1,"sex":0,"age":30,"costume":"today.everyday"}}],
  "props": [{"id":"dish","name":"皿","prop":"plate"}],
  "scenes": [{ "id": "s1", "title": "皿を机に置く", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at":{"ann":"behind-table","dish":"ann"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"ann","size":"knees"},{"id":"e1-1","do":"say","who":"ann","text":"これは、ここに置きます。"}] },
      { "id": "b2", "events": [{"id":"e2-0","do":"shot","on":"ann","size":"knees"},{"id":"e2-1","do":"putDown","who":"ann","what":"dish"}] },
      { "id": "b3", "events": [{"id":"e3-0","do":"shot","on":"dish","size":"chest","height":"above"},{"id":"e3-1","do":"wait","long":"long"}] }] }] }
```

- 漆の皿にする: `dish` に `"values": { "stuff": "lacquer" }` を足す
- 鉢にする: `dish` に `"values": { "high": 0.11 }` を足す

<!-- 確かめた版 1-4e7358 -->
