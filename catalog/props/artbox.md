# 画家の机の道具（顔料の練り板・橋の図入り手稿・画材箱）

初めは白い練り板、顔料、石の練り棒、卵黄の碗と卵の殻が並ぶ。道具は一式で置く。橋の図と鏡文字は工房のために描いた架空の手稿。

- 使える所: JSON の台本
- 別名: 三角定規、直尺、インク壺、筆洗い、テンペラ、顔料皿、練り具、絵の具作り、絵具箱、製図板、作図道具、卵黄、画家のアトリエ、tempera、pigment grinding、sketchbook、inkwell、ruler
- 向く: 製図工の机で見開きの手稿に描かれた橋のアーチを見比べる場面、画家の机に卵黄と顔料を並べてテンペラの準備を見せる場面、画材箱の脇に筆洗いがある場面
- 向かない: 板の上で実際に顔料を練る場面。手に持たせる筆は `props/paintbrush`
- 置き方: `stages/room` の木の机の `table-middle` に置き、人は `behind-table`
- 撮り方: 高い位置からの接写で図と鏡文字が読める。三角定規の端は切れやすい
- 色: `pigment` は練り板と小鉢、画材箱の一色を選ぶ。絵筆の `paint` と色名をそろえられる

| `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `tempera` | 卵黄テンペラの練り台 | 絵の具の小鉢、練り石、練り棒、顔料を練る道具 | 白い板と練り石の横に顔料と卵黄、半分に割れた卵の殻 |
| `manuscript` | 図入りの手稿 | 鏡文字、直尺、三角定規、インク壺、手帳、製図 | 見開きの両脇に定規と黒いインク壺 |
| `case` | 画材箱 | 筆箱、筆洗い、ふきん、画材セット | 仕切りのある木箱に4色の小鉢と筆。横に水の器と布 |

| 手稿の値 `page` | 姿 |
| --- | --- |
| `blank` | 見開きの白紙 |
| `arch` | 左に円弧とアーチの図 |
| `notes` | 右にも三連アーチと鏡文字の ARCO。下の細かい字は線で表す |

机に開いた手稿の橋の図と鏡文字に寄る台本。このまま動く。

```json
{ "format": 2, "title": "橋のアーチを描いた手稿", "seed": 1,
  "stages": {"room1": {"name": "工房", "like": "room", "values": {"style": "western", "table": "wood", "wide": 9, "deep": 8, "high": 3.6}}},
  "cast": [{"id": "drafter", "name": "製図工", "person": {"seed": 5, "sex": 1, "age": 33, "costume": "renaissance.workshop"}}],
  "props": [{"id": "it", "name": "橋のアーチを描いた手稿", "prop": "artbox", "values": {"kind": "manuscript"}}],
  "scenes": [{ "id": "s1", "title": "橋のアーチを描いた手稿", "stage": "room1", "time": "day", "seen": "as-film",
    "begins": {"at": {"drafter": "behind-table", "it": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "chest", "height": "high"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "close", "height": "high"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-6fe842 -->
