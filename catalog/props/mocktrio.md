# 三羽のマネシツグミ（島ごとの違いを並べて見せる鳥の標本の台）

長い茶色の板に、灰色の鳥が三羽同じ向きに並んで立ち、板の手前に赤、青、黄色の付いた札がある。胸の模様が少しずつちがう。
板の幅は3.34 mで、鳥を大きくした展示の模型。ダーウィンがガラパゴスの島々で集めた鳥の話の図で、札の色は見分けるための作り物。

- 使える所: JSON の台本
- 別名: マネシツグミ、まねしつぐみ、鳥、小鳥、三羽の鳥、灰色の鳥、鳥の標本、標本、島の鳥、ガラパゴス、ダーウィン、進化、mockingbird、Galapagos birds
- 向く: 学者が、島ごとに鳥の模様がちがうことに気づいて話す場面。三つの島の鳥を見くらべる画
- 向かない: 鳥が鳴く、飛ぶ、動く場面（動かない）
- 置き方: `stages/room`（幅12 m、奥行き10 m、机を無し）の `floor-middle`、人は後ろの `behind-table`。向きを指定しない寄りで札の面が映る
- 撮り方: 物を狙う全身か膝までの寄りで三羽と札が入る。胸までの寄りは両端が切れ、接写は一羽の脚だけになる
- 注意: 横から撮ると三羽が重なる
- 近い物: くちばしのちがう十二羽の引き出しは `props/birddrawer`、島へ渡った鳥の変化の図は `props/islandbirds`

学者が、三羽の鳥の模様のちがいを話す台本。このまま動く。

```json
{ "format": 2, "title": "マネシツグミ", "seed": 1,
  "stages": {"hall": {"name": "標本の部屋", "like": "room", "values": {"table": "none", "switch": "none", "wide": 12, "deep": 10, "high": 4, "windows": 2}}},
  "cast": [{"id": "ann", "name": "学者", "person": {"seed": 12, "sex": 1, "age": 40, "wear": {"top": "shirtVest", "over": "frockCoat", "bottom": "straight", "shoes": "leather", "overColour": "#3d4a52", "topColour": "#e8e2d4", "bottomColour": "#4a4640"}}}],
  "props": [{"id": "it", "name": "マネシツグミ", "prop": "mocktrio"}],
  "scenes": [{ "id": "s1", "title": "マネシツグミ", "stage": "hall", "time": "day", "seen": "as-film",
    "begins": { "at": {"ann": "behind-table", "it": "floor-middle"} },
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "it", "size": "whole"},
        {"id": "e2", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "ann", "size": "whole", "with": "it"},
        {"id": "e5", "do": "say", "who": "ann", "text": "島ごとに、むねのもようがちがう。"}] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "it", "size": "knees"},
        {"id": "e7", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-a23f07 -->
