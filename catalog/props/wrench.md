# スパナ（ねじを締める工具。口の開いた形と輪の形）

平たい金属の柄の端に、二またの口が開いた頭が付く灰色の工具。値で、輪になった頭にもなる。
長さは約27 cmで、片手で柄を握る。簡素な絵柄で、今の工場や整備の道具。

- 使える所: JSON の台本
- 別名: スパナ、レンチ、めがねレンチ、工具、道具、整備道具、修理道具、整備工場、工場、格納庫、車庫、ボルトを締める、wrench、spanner、tool、repair、mechanic
- 向く: 整備士がしゃがんで管のふたのねじを締め、立って知らせる場面。仕事仲間に工具を手渡す場面
- 向かない: 物をたたく場面（`props/hammer`）
- 置き方: `stages/room`（`style` を `warehouse`、机を無し（値 table を none）、幅12・奥行き10・高さ5）の `floor-middle`
- 置き方: 締める人には初めから持たせ、直す物の `props/tankcap` を同じ立ち位置に置く
- 撮り方: 締める間は人を狙い `side` の膝上。顔と手は見えるが、工具は手とふたに重なって小さい
- 撮り方: 工具を見せるのは、締めた後に立った姿。胸までの寄りは下が切れて工具が入らないので、膝上にする
- 時間: 締めるのは約9秒（しゃがむ分を含む）。終わると立ち、工具を手に持ったまま残る

| 値 `jaw` | 姿 |
| --- | --- |
| `open` | 頭が二またに開いた口 |
| `ring` | 頭が丸い輪 |

値 `stuff` は色で、`steel` は灰色、`iron` は黒に近い紺、`brass` はくすんだ茶色。値 `long`（0.2〜0.42）は長さ。

整備士が管のふたのねじを締めて、知らせる台本。このまま動く。

```json
{ "format": 2, "title": "ふたのねじを締める", "seed": 1,
  "stages": {"shed":{"name":"作業場","like":"room","values":{"style":"warehouse","table":"none","wide":12,"deep":10,"high":5}}},
  "cast": [{"id":"ken","name":"ケン","person":{"seed":4,"sex":1,"age":40,"costume":"work.mechanic"}}],
  "props": [{"id":"tool","name":"スパナ","prop":"wrench"},
    {"id":"cap","name":"管のふた","prop":"tankcap"}],
  "scenes": [{ "id": "s1", "title": "ふたのねじを締める", "stage": "shed", "time": "day", "seen": "as-film",
    "begins": {"at":{"ken":"floor-middle","tool":"ken","cap":"floor-middle"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"ken","size":"knees","with":"cap","from":"side"},{"id":"e1-1","do":"use","who":"ken","what":"tool","how":"mend","on":"cap"}] },
      { "id": "b2", "events": [{"id":"e2-0","do":"shot","on":"ken","size":"knees"},{"id":"e2-1","do":"say","who":"ken","text":"これで、ねじは締まった。"}] }] }] }
```

- 輪の形にする: `tool` に `"values": { "jaw": "ring" }` を足す

<!-- 確かめた版 1-57ab6a -->
