# コショウの粒を入れた水の鉢

青い線の入った白い浅い鉢に茶色がかった水が張られ、黒や茶の丸いコショウの粒が見える。鉢の外にも数粒ある。
1676年にコショウの辛さを調べていたレーウェンフックの話が元。横36 cmほどの簡素な絵柄。

- 使える所: JSON の台本
- 別名: コショウ水、胡椒、黒こしょう、こしょうの粒、香辛料、スパイス、辛さの実験、水につける、浸す、レーウェンフック、pepper、peppercorn、pepper water
- 向く: コショウはなぜ辛いのかと、水につけて調べ始める場面。机の上の実験の水を上から見せる画
- 向かない: 水の中の生き物を見せる画は `props/pepperview`。鉢を手に取る、粒を入れる動作
- 置き方: `stages/room`（値 table は wood）の机の `table-middle`、人は `behind-table`。
- 撮り方: 人を狙う膝までの寄りを front で撮ると顔と鉢が映る。物は、高さ high の接写で水面と粒が大きく映る
- 近い物: 布の上の大きな一滴と浅い器を見せる模型は `props/linenpool`
- 時間: 動かない。手に取ることもできない

レーウェンフックがコショウの水を前に話す台本。このまま動く。

```json
{ "format": 2, "title": "コショウの水", "seed": 1,
  "stages": {"study": {"name": "仕事部屋", "like": "room", "values": {"table": "wood"}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 44, "origin": {"white": 1}, "hair": {"kind": "bigCurls", "hat": "none"}, "wear": {"top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "shoulders": "none", "slung": "none"}}}],
  "props": [{"id": "pepperbowl", "name": "コショウの水", "prop": "pepperbowl"}],
  "scenes": [{ "id": "s1", "title": "コショウの水", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"antoni": "behind-table", "pepperbowl": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "antoni", "size": "knees", "from": "front"}, {"id": "e2", "do": "say", "who": "antoni", "text": "コショウは、なぜ辛いのでしょう。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "pepperbowl", "height": "high", "size": "close"}, {"id": "e4", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "antoni", "size": "knees", "from": "front"}, {"id": "e6", "do": "say", "who": "antoni", "text": "水につけて、調べてみます。"}]}] }] }
```

- 机ごと少し引いて見せる: 2拍目の `size` を `"chest"` にする

<!-- 確かめた版 2-85635b -->
