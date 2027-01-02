# 鳥の足についた土の玉（となりに、たまご三つ）

長い板に、赤い鳥の足が横に寝ていて、足先を大きな茶色の土の塊が包み、となりに薄茶のたまごが三つ並ぶ。土には緑の細い筋が付く。
幅3.3 mの大きな展示で、角ばった簡素な絵柄。ダーウィンの、鳥が足の土で種を運ぶ話を大きくした図。

- 使える所: JSON の台本
- 別名: 鳥の足、足の土、土の玉、泥のかたまり、土くれ、たまご三つ、重さくらべ、種を運ぶ鳥、種の散布、渡り鳥、ダーウィン、bird leg、seed dispersal
- 向く: 学者が、鳥の足に付いた土はたまご三つほども重いと話し、鳥が土ごと種を運ぶことを考える場面
- 向かない: 土から草が芽を出して花が咲く場面（動かない）。それは `props/footrush`
- 置き方: `stages/room`（幅12 m、奥行き10 m、机を無し）の `floor-middle`、人は後ろの `behind-table`
- 撮り方: 物を狙う全身か膝までの寄りで板の全部が入る。胸までの寄りは端が切れ、接写は土と足の一部だけになる

学者が、鳥の足の土の玉の重さを話す台本。このまま動く。

```json
{ "format": 2, "title": "足の土の玉", "seed": 1,
  "stages": {"hall": {"name": "標本の部屋", "like": "room", "values": {"table": "none", "switch": "none", "wide": 12, "deep": 10, "high": 4, "windows": 2}}},
  "cast": [{"id": "ann", "name": "学者", "person": {"seed": 12, "sex": 1, "age": 40, "wear": {"top": "shirtVest", "over": "frockCoat", "bottom": "straight", "shoes": "leather", "overColour": "#3d4a52", "topColour": "#e8e2d4", "bottomColour": "#4a4640"}}}],
  "props": [{"id": "it", "name": "足の土", "prop": "mudleg"}],
  "scenes": [{ "id": "s1", "title": "足の土の玉", "stage": "hall", "time": "day", "seen": "as-film",
    "begins": { "at": {"ann": "behind-table", "it": "floor-middle"} },
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "it", "size": "whole"},
        {"id": "e2", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "ann", "size": "whole", "with": "it"},
        {"id": "e5", "do": "say", "who": "ann", "text": "この土の玉は、たまご三つと同じ重さだ。"}] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "it", "size": "knees"},
        {"id": "e7", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-1b9650 -->
