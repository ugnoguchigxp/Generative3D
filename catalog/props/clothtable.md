# 布屋の机の品（布の巻き、リボン、ボタン、物差し）

色の違う布の巻きが積まれ、広げた青い縞の布に木の物差しが載る。手前に色の違う小さな巻きと、ボタンを並べた茶色の板がある。
デルフトで布を商ったレーウェンフックの店の机が元。横1.12 mの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 反物、布地、生地、織物、服地、呉服、布屋、仕立て屋、手芸用品、リボン、ボタン、物差し、ものさし、商品、店先、draper、fabric、cloth、ribbon
- 向く: 布屋の主人が店の品と物差しを見せて話す場面。昔の町の商売や裁縫の材料を机の上で見せる画
- 向かない: 布を手に取る、裁つ、測る動作。壁一面の布の棚は `props/clothwall`
- 置き方: `stages/room`（値 table は wood）の机の `table-middle`、人は `behind-table`。
- 撮り方: 人を狙う膝までの寄り（front）は顔が映るが、手前の品は字幕に隠れる。全部は物を狙う膝までの寄り（高さ high）で見せる
- 注意: 物を狙う胸までの寄りと接写は、縞の布と巻きが主になり、ボタンなど手前の品が切れる
- 時間: 動かない。手に取ることもできない

布屋の主人レーウェンフックが店の品を示す台本。このまま動く。

```json
{ "format": 2, "title": "布の店の机", "seed": 1,
  "stages": {"study": {"name": "仕事部屋", "like": "room", "values": {"table": "wood"}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 44, "origin": {"white": 1}, "hair": {"kind": "bigCurls", "hat": "none"}, "wear": {"top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "shoulders": "none", "slung": "none"}}}],
  "props": [{"id": "clothtable", "name": "布とボタン", "prop": "clothtable"}],
  "scenes": [{ "id": "s1", "title": "布の店の机", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"antoni": "behind-table", "clothtable": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "antoni", "size": "knees", "from": "front"}, {"id": "e2", "do": "say", "who": "antoni", "text": "うちの店は、布とリボンを売っています。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "clothtable", "height": "high", "size": "knees"}, {"id": "e4", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "antoni", "size": "knees", "from": "front"}, {"id": "e6", "do": "say", "who": "antoni", "text": "布は、この物差しではかります。"}]}] }] }
```

- 布と物差しに寄る: 2拍目の `size` を `"close"` にする（ボタンは映らない）

<!-- 確かめた版 1-0a3221 -->
