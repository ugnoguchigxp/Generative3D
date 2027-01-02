# 台に載せた、レンズの望遠鏡

真鍮の輪がはまった長い茶色の筒が、木の三脚の上で斜め上を向く。
18〜19世紀の天文学者が使ったような形で、高さは約1.8 m。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 望遠鏡、天体望遠鏡、屈折望遠鏡、テレスコープ、天体観測、星を見る道具、月や惑星の観察、telescope
- 向く: 昔の学者の部屋や庭に望遠鏡を置き、そばの人が星の話をする画
- 向かない: のぞく、向きを変える場面。手に持つ遠眼鏡、反射望遠鏡、今の大望遠鏡。17世紀の話には形が新しい
- 置き方: `stages/room`（机を無し、幅12・奥行き10・高さ4 m）の `floor-middle`。人は `floor-middle-beside`
- 値: `long`（0.7〜1.8 m）、`up`（回る所の高さ、0.6〜1.4 m）、`tilt`（上向き、0〜75°）、`stuff` は筒の材料
- 注意: `up` が低いか `long` が長いと、後ろの端が床に当たらない角度まで `tilt` は減る
- 撮り方: 全身の寄りを望遠鏡に向けると、筒の先から脚まで入る
- 近い物: 人が手に持って目の前でのぞく道具は、小さな顕微鏡の `props/handlens`

| 値 `stands` | 姿 |
| --- | --- |
| `tripod`（初め） | 細い三本の脚 |
| `post` | 十字の足が付いた一本の柱 |

部屋の望遠鏡のそばで、人が話す台本。このまま動く。

```json
{ "format": 2, "title": "望遠鏡のある部屋", "seed": 1,
  "stages": {"hall": {"name": "会議室", "like": "room", "values": {"table": "none", "wide": 12, "deep": 10, "high": 4}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "scope", "name": "望遠鏡", "prop": "telescope"}],
  "scenes": [{ "id": "s1", "title": "望遠鏡のある部屋", "stage": "hall", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "floor-middle-beside", "scope": "floor-middle"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "scope", "size": "whole", "with": "ann"}, {"id": "e2", "do": "say", "who": "ann", "text": "これで星を見ていたそうです。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "scope", "size": "far"}, {"id": "e4", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-b0fbba -->
