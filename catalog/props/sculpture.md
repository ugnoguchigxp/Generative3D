# 彫刻台の大理石の胸像（角材・荒彫り・完成）と蝋の習作

木の作業台に白い石が載り、彫りかけの顔の下に石片が散る。巻き毛でひげのある架空の男性像。赤い蝋の習作は同じ形を小さくしたもの。

- 使える所: JSON の台本
- 別名: 石彫、彫刻家、彫りかけの胸像、大理石の塊、石像、彫像、彫刻台、蝋模型、習作、marble bust、sculpture、wax model
- 向く: 彫刻家が荒彫りの胸像の横に立つ場面、石工の作業台に大理石の角材を置く場面、蝋の習作と仕上げた胸像を見比べる場面
- 向かない: 打撃に合わせて石が削れる場面。小さな石を運ぶなら `props/fieldstone`
- 置き方: `stages/room` の机を無しにして台を `floor-middle`、人を `floor-middle-beside` に置く。台のない蝋の習作は木の机の `table-middle`
- 撮り方: 台と顔は膝までの寄りで入る。接写では石の根元と破片が映り、顔は切れる

| 値 `stage` | 姿 |
| --- | --- |
| `block` | 角を落とした大理石の角材 |
| `rough` | 母岩の前から顔が現れた荒彫り。手前に石片 |
| `polished` | 肩と衣のひだ、丸い台座まで削った白い胸像 |
| `wax` | 赤褐色の小さな蝋の習作 |

| 値 `stand` | 姿 |
| --- | --- |
| `bench` | 横木を渡した四脚の彫刻台付き |
| `none` | 木の台を外した姿 |

彫りかけの胸像と彫刻家を見せる台本。このまま動く。

```json
{ "format": 2, "title": "石の中から現れる顔", "seed": 1,
  "stages": {"room1": {"name": "工房", "like": "room", "values": {"style": "western", "table": "none", "wide": 9, "deep": 8, "high": 3.6}}},
  "cast": [{"id": "sculptor", "name": "彫刻家", "person": {"seed": 5, "sex": 1, "age": 33, "costume": "renaissance.workshop"}}],
  "props": [{"id": "it", "name": "石の中から現れる顔", "prop": "sculpture", "values": {"stage": "rough"}}],
  "scenes": [{ "id": "s1", "title": "石の中から現れる顔", "stage": "room1", "time": "day", "seen": "as-film",
    "begins": {"at": {"sculptor": "floor-middle-beside", "it": "floor-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole", "with": "sculptor"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "knees", "from": "front"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-6d1ee7 -->
