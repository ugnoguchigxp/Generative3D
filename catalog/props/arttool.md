# 石彫ノミと画家の手道具（左官ごて・転写用の粉袋・手鏡）

木の握りの両端に鉄の刃と打撃面が付く。刃先は3種類。別の道具に替えると、布を絞った袋や丸い鏡にもなる。工房を想定した簡素な形。

- 使える所: JSON の台本
- 別名: 歯付きノミ、尖りノミ、平ノミ、彫刻刀、石ノミ、石工、たがね、鑿、彫刻道具、フレスコ画の道具、スポルヴェロ、石を彫る道具、アフロディテの手鏡、アフロディーテの鏡、美の女神の鏡、stone carving chisel、trowel、pouncing bag、hand mirror
- 向く: 石工が作業台から歯付きノミを手に取る場面、徒弟が下絵の転写に使う木炭粉の布袋を持つ場面、画家が手鏡を持ち上げる場面、アフロディテが丸い手鏡を胸の横に立てる場面
- 向かない: 片手でノミを支えて反対の手で打つ場面。槌だけを振るなら `props/hammer`
- 置き方: `stages/room` の木の机で、人と道具を `behind-table` に置く
- 撮り方: 道具を高い位置から接写してから拾わせる。握ると短い刃先が指に隠れやすい
- 注意: 道具を持ち替えても石や壁の形は変わらない。鏡は銀色で、人物を映す機能はない

| 値 `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `point` | 尖りノミ | 荒彫り、ポイントチゼル | 細く尖った一本の先 |
| `claw` | 歯付きノミ | 歯鑿、爪ノミ、claw chisel | 平たい先に短い歯が並ぶ |
| `flat` | 平ノミ | 平鑿、仕上げノミ | まっすぐな幅の広い刃 |
| `trowel` | 左官ごて | 漆喰ごて、塗りごて | 平たい金属の板の上に木の柄 |
| `pounce` | 粉袋 | 炭粉袋、木炭粉の布袋 | 淡い布を丸く膨らませて紐で絞った袋 |
| `mirror` | 手鏡 | 柄鏡、丸鏡、アフロディテの手鏡、Aphrodite、hand mirror | 真鍮色の丸い縁と木の柄。全長約31 cmで、柄を片手で握る |

机に置いた歯付きノミを石工が拾う台本。このまま動く。

```json
{ "format": 2, "title": "石を削る歯付きノミ", "seed": 1,
  "stages": {"room1": {"name": "工房", "like": "room", "values": {"style": "western", "table": "wood", "wide": 9, "deep": 8, "high": 3.6}}},
  "cast": [{"id": "carver", "name": "石工", "person": {"seed": 5, "sex": 1, "age": 33, "costume": "renaissance.workshop"}}],
  "props": [{"id": "it", "name": "石を削る歯付きノミ", "prop": "arttool", "values": {"kind": "claw"}}],
  "scenes": [{ "id": "s1", "title": "石を削る歯付きノミ", "stage": "room1", "time": "day", "seen": "as-film",
    "begins": {"at": {"carver": "behind-table", "it": "behind-table"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "close", "height": "high"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "carver", "size": "knees"}, {"id": "e4", "do": "pickUp", "who": "carver", "what": "it"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "it", "with": "carver", "size": "chest"}, {"id": "e6", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-3ad51f -->
