# 机の上のひとそろい（茶、食事、料理、書類、書道、裁縫、化粧、お絵かき、レジ、花びん）

机の上に、そこで何をしているかが分かる小物が一度に並ぶ。初めは、紙と本と筆記具。
共用の小物を並べた、簡素な絵柄。幅0.7 m、奥行き0.35 m。

- 使える所: JSON の台本
- 別名: 茶道具、お茶、お膳、定食、食事、ご飯、みそ汁、料理、調理道具、書類、書き物、硯、筆、習字、裁縫道具、針山、ミシン、化粧品、化粧道具、鏡、クレヨン、絵の具、画材、レジ、会計、花瓶、花びん、生け花、tea set、meal、papers、sewing、makeup、cash register
- 向く: 店の勘定台、書斎、楽屋、食堂、仕立て屋、教室。机が空だと場所が分からない所
- 向かない: 手に取る物。話の中で使う物は、`props` に別に出す
- 置き方: 机（`props/table`）の上に置く。机の真ん中には、ほかの物が置けなくなる
- 撮り方: 引きだと小さいので、胸までの寄りで見せる
- 近い物: 品の並ぶ棚は `props/shelves`

| 値 `kind` | 並ぶ物 |
| --- | --- |
| `papers`（初め）・`writing` | 紙と本と筆記具、紙と硯と筆 |
| `tea`・`meal`・`cooking` | 盆の茶、ご飯と汁、料理の道具 |
| `sewing`・`makeup`・`drawing` | 裁縫の道具、化粧の道具、クレヨンと絵の具 |
| `till` | 小さなレジと電卓 |
| `vase` | 白い花を生けた花びん |

書道の部屋の台本。このまま動く。

```json
{ "format": 2, "title": "書道の部屋", "seed": 1,
  "stages": {"place": {"name": "書道の部屋", "like": "room", "values": {"style": "japanese"}, "set": {"laid": 2, "things": [
        {"id": "desk", "prop": "table", "values": {"high": 0.45, "wide": 1.2}, "at": {"in": "middle"}},
        {"id": "paper", "prop": "tabletop", "values": {"kind": "writing"}, "at": {"on": "desk"}},
        {"id": "words", "prop": "hanging", "values": {"kind": "scroll", "words": "永遠"}, "at": {"in": "back"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "書道の部屋", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "一文字ずつ、ゆっくり書きます。"}]}]}] }
```

<!-- 確かめた版 1-b990d5 -->
