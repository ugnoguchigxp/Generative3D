# 振り子（天井から針金で下げた真鍮の球）

天井の板から細い針金で真鍮色の球が下がり、球の下に尖った先がある。球は左右に揺れる。天井の高さ2.45 mの部屋に合わせた大きさで、天井が高い所では板が上から下がる鉄の棒に付く。平らな陰影の絵柄。

- 使える所: JSON の台本
- 別名: 振り子、ふりこ、フーコーの振り子、ガリレオの振り子、揺れる球、真鍮の球、重り、おもり、地球の自転の実験、物理の実験、pendulum、Foucault pendulum、swinging ball
- 向く: 地下室で、学者が揺れる球を見守る場面。糸を焼いて球を放ち、地球の回転を調べる実験の場面
- 向かない: 振り子を持ち運ぶ場面（持てない）
- 置き方: `stages/room`（`style` medieval、幅5、奥行き4.5、高さ2.45、平らな天井、机を無し）の `floor-middle`。人も同じ立ち位置で後ろに立つ
- 撮り方: 胸までの低い寄りは球が大きく、後ろの人は脚だけになる。全身の低い寄りなら天井の板まで入る
- 近い物: 球の先だけの接写は `props/pendulumtip`、大広間の大きい振り子は `props/greatpendulum`、卓に載る小さい物は `props/turntable`

| 値 `does` | 姿 |
| --- | --- |
| `no-marks` | 床に何も無く、球が揺れる |
| `starts` | 足元にろうそくと支柱が出て、糸が焼き切れると球が放れる |

地下室で、揺れる振り子を学者が見守る台本。

```json
{ "format": 2, "title": "揺れる振り子", "seed": 1,
  "stages": {"cellar": {"name": "フーコーの家の地下室", "like": "room", "values": {"style": "medieval", "sun": "none", "lamp": "pierced", "wide": 5, "deep": 4.5, "high": 2.45, "ceiling": "flat", "windows": 0, "wallStuff": "stone-wall", "floorStuff": "slab-floor", "lamps": 1, "table": "none"}}},
  "cast": [{"id": "man", "name": "フーコー", "person": {"seed": 1819, "sex": 1, "age": 31, "costume": "gaslight.gentleman"}}],
  "props": [{"id": "weight", "name": "振り子", "prop": "pendulum", "values": {"does": "no-marks"}}],
  "scenes": [{ "id": "s1", "title": "揺れる振り子", "stage": "cellar", "time": "night", "seen": "as-film",
    "begins": {"at": {"man": "floor-middle", "weight": "floor-middle"}, "faces": {"man": "weight"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "weight", "size": "chest", "height": "low"}, {"id": "e2", "do": "comeOpen", "what": "weight"}, {"id": "e3", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "man", "size": "knees", "with": "weight"}, {"id": "e5", "do": "say", "who": "man", "text": "ゆっくりと、揺れている。"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "weight", "size": "whole", "height": "low"}, {"id": "e7", "do": "wait", "long": "long"}]} ] }] }
```

- 糸を焼いて放つ形にする: `weight` の `values` を `{ "does": "starts" }` にする

<!-- 確かめた版 2-eadbdb -->
