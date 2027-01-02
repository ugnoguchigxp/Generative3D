# 木の長椅子（背のないベンチ・背のあるベンチ）

両端の板で支えた木の長いベンチ。初めの姿は背が無く、値で背もたれや肘掛けが付く。
幅は約1.3 mで、二人分の幅があるが、座れるのは一人。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 長椅子、長いす、ベンチ、木のベンチ、待合の椅子、駅のベンチ、公園のベンチ、病院の椅子、腰掛け台、背もたれのあるベンチ、家具、bench、settle
- 向く: 待合所や廊下で、長いこと待っている人がベンチに座り、立っている人が声をかける場面
- 向かない: 二人が並んで座る場面（`props/stool` を2つ置く）。柔らかい居間の椅子は `props/sofa`。運んで動かす椅子は `props/chair`
- 置き方: 始めから床に置き、持てない。`stages/room` では `by-the-window` に座る人と置き、相手を `floor-middle` に立たせると顔が見える
- 撮り方: 座った人を膝までの寄りで撮ると顔と背もたれが映る。長椅子の全体は、二人の全身の寄りで見せる
- 注意: 背の有る無しは値 `back` で決まる。初めの値は背が無い
- 近い物: 駅の備え付けのベンチは舞台 `stages/station-platform`、`stages/station-hall` にある。こちらは部屋にも屋外にも置ける

| 値 `back` | 姿 |
| --- | --- |
| `none`（初めの値） | 背が無い |
| `upright`、`across`、`board` | 縦の桟がたくさん、横の桟3本、一枚板 |
| `hoop`、`padded` | 上が丸い曲げ木に桟、布張り |
| `top`: `board`（初め）、`slats` | 一枚板、すき間のあるすのこの座面 |
| `top`: `woven`、`padded` | 編んだ薄茶の座面、灰色の布張り |

色だけの値: `wood`、`cover`、`base`（`stands` が `runners` のときの金属）。`arms`、`stands`、`wide`（0.5〜1.8 m）でも形が変わる。`wide` を 0.6 ほどにし、`arms` と `back` を `padded` にすると、一人用のひじ掛け椅子になる。

待合所の長椅子に座った人に、立っている人が声をかける台本。このまま動く。

```json
{ "format": 2, "title": "廊下で待つ", "seed": 1,
  "stages": {"heya": {"name": "待合所", "like": "room", "values": {"table": "none"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [{"id": "settle", "name": "長椅子", "prop": "settle", "values": {"back": "across", "wood": "walnut"}}],
  "scenes": [{ "id": "s1", "title": "待合所", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "by-the-window", "settle": "by-the-window", "ben": "floor-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e2", "do": "sit", "who": "ann", "on": "settle", "already": true}, {"id": "e3", "do": "wait", "long": "short"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e5", "do": "say", "who": "ann", "text": "もう二時間も、ここで待っています。"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e7", "do": "say", "who": "ben", "text": "もうすぐ、順番が来ますよ。"}]}] }] }
```

- 背のないベンチにする: `settle` の `values` の `back` を `"none"` にする

<!-- 確かめた版 1-c70343 -->
