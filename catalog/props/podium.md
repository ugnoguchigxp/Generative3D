# クイズの解答台（蓋の下に物を隠せる台）

青緑色の縦長の箱形の台で、正面の白っぽい板に丸い印があり、蓋の上に小さな丸い電球が載る。蓋は起こせて、下に赤い内張りの浅い空洞がある。高さは0.80 mで、大人の腰ほど。

- 使える所: JSON の台本
- 別名: 解答台、回答席、解答席、クイズの台、早押し台、台、講壇、クイズ番組、ゲームの台、隠し場所、蓋の開く台、podium、quiz stand、lectern、buzzer stand
- 向く: クイズの解答者が台の蓋を開け、隠してあった鍵を取り出す場面
- 向かない: 台を持ち運ぶ場面（持てない）
- 置き方: `stages/room`（机を無し）の `floor-middle` に、解答者と同じ立ち位置で置く
- 撮り方: 人と一緒の全身の寄りでは台が横向きになる。中は、後ろから見下ろす胸までの寄りで台を狙う
- 近い物: 金・銀・鉛の小箱を台に載せた物は `props/casket`

| 値 `sign` | 正面の印と色 |
| --- | --- |
| `ring` | 丸い輪。台は青緑色 |
| `wedge` | 角の丸い三角。台は赤茶色 |

解答者が台を開けて鍵を取り出す台本。このまま動く。

```json
{ "format": 2, "title": "解答台を開ける", "seed": 1,
  "stages": {"r": {"name": "クイズの部屋", "like": "room", "values": {"wide": 9, "deep": 7, "high": 3.6, "windows": 0, "table": "none"}}},
  "cast": [{"id": "ann", "name": "解答者", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.smart"}}],
  "props": [{"id": "stand", "name": "解答台", "prop": "podium"}, {"id": "key", "name": "ぜんまいの鍵", "prop": "winding-key"}],
  "scenes": [{ "id": "s1", "title": "解答台を開ける", "stage": "r", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "floor-middle", "stand": "floor-middle", "key": "stand"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "stand", "size": "whole"}, {"id": "e2", "do": "say", "who": "ann", "text": "答えは、この台の中にあります。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "with": "stand", "size": "whole"}, {"id": "e4", "do": "open", "who": "ann", "what": "stand"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "stand", "size": "chest", "height": "above", "from": "back"}, {"id": "e6", "do": "wait", "long": "long"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e8", "do": "pickUp", "who": "ann", "what": "key"}]},
      {"id": "b5", "events": [{"id": "e9", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e10", "do": "say", "who": "ann", "text": "鍵が出てきました。"}]}] }] }
```

- 三角の印の台にする: `stand` の `values` を `{ "sign": "wedge" }` にする

<!-- 確かめた版 1-da9b97 -->
