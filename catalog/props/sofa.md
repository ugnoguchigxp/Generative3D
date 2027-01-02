# 布張りのソファ（1人掛けから3人掛け）

厚いクッションの座面と背もたれ、箱形の肘掛けに短い脚が付いた布張りのソファ。値 `wide` で1人掛けにも3人掛けにもなる。
幅は初め約1.5 mで、座れるのは一人。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: ソファ、ソファー、長椅子のソファ、二人掛け、安楽椅子、ひじ掛けソファ、居間の椅子、リビングの椅子、くつろぐ椅子、家具、sofa、couch、armchair
- 向く: 居間や応接室で、深く腰かけた人が、立っている相手に打ち明け話をする場面
- 向かない: ソファに寝そべる場面（腰かけるだけ）。二人で並んで座る場面（`props/stool` を2つ置く）
- 置き方: 始めから置いて動かせない。`stages/room` では `by-the-window` に座る人と置き、相手を `floor-middle` に立たせる
- 撮り方: 膝までの寄りで顔と肘掛けが映る。部屋の `floor-middle` に置くと、背の側が写り、接写は背の布だけになる
- 時間: 腰かけるのは約2秒
- 近い物: 木の固いベンチは `props/settle`。背の細い木の椅子は `props/chair`。寝台の縁に座るのは `props/bed`

| 値 | 姿 |
| --- | --- |
| `wide`: 0.75、1.5（初め）、2.2 | 1人掛け、2人掛け、3人掛け |
| `arms`: `square`（初め）、`round` | 箱形、丸く巻いた肘掛け |
| `arms`: `wood`、`none` | 木の枠の肘掛け、肘掛け無し |
| `back`: `cushions`（初め）、`firm`、`folds` | クッション2つ、1枚の固い張り、縦の畝 |

`cover` と `wood` は色だけの値。`pillows`（小さい枕）は0〜2個。

紺のソファに腰かけた人が、立っている相手に打ち明ける台本。このまま動く。

```json
{ "format": 2, "title": "居間の打ち明け話", "seed": 1,
  "stages": {"heya": {"name": "居間", "like": "room", "values": {"table": "none"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [{"id": "sofa", "name": "ソファ", "prop": "sofa", "values": {"cover": "nap-blue", "pillows": "two", "arms": "round"}}],
  "scenes": [{ "id": "s1", "title": "居間", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "by-the-window", "sofa": "by-the-window", "ben": "floor-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e2", "do": "sit", "who": "ann", "on": "sofa"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e4", "do": "say", "who": "ann", "text": "実は、仕事を辞めようと思うの。"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e6", "do": "say", "who": "ben", "text": "急にどうしたんだい。"}]}] }] }
```

- 1人掛けにする: `sofa` の `values` に `"wide": 0.75` を足す

<!-- 確かめた版 1-28491d -->
