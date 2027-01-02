# 背もたれのある木の椅子（食卓の椅子・肘掛け椅子）

木の枠に座板、縦の桟の背もたれを持つ一人用の椅子。値で背の形、肘掛け、脚の作りが大きく変わる。
両手で抱えて運び、下ろして座れる。面の平らな簡素な絵柄で、特定の時代の物ではない。

- 使える所: JSON の台本
- 別名: 椅子、いす、イス、食卓の椅子、ダイニングチェア、肘掛け椅子、木の椅子、教授の椅子、家具、chair、armchair
- 向く: 老人が肘掛け椅子に腰かけて、立っている聞き手に昔話をする場面。人が椅子を運んできて、窓ぎわに置いて座る場面
- 向かない: 布張りのふかふかの椅子にくつろぐ場面は `props/sofa`。運転する場面は `props/drivingseat`
- 置き方: `stages/room` の机の後ろ（`behind-table`）に置くと、机をはさんだ向こうの床に立つ（四人掛けの机では端の床）。そこには座れず、手も届かない。机で座る場面は、部屋に付いている腰掛けを使うか、部屋を組み立てる
- 組み立て: `stages` の `set` に書くと、机に寄せて何脚でも並べられ、座れる（[部屋を組み立てる](../../docs/play.md#部屋を組み立てる)）
- 置き方: `stages/room` では座る人と同じ `by-the-window` に置き、相手を `floor-middle` に立たせる。`floor-middle-beside` では背の側が写ることがある
- 撮り方: 座った人を膝までの寄りで撮ると顔が大きく映るが、椅子はほとんど体に隠れる。椅子は二人の全身で見せる
- 時間: 椅子の前に立っていれば約2秒で座る。運んできて座るなら、拾うのに約4秒、下ろすのに約4.5秒、座るのに約4秒
- 注意: 衣装を決めないとリュックが付くことがあり、背もたれを突き抜ける。厚い上着は肘掛けに埋まる
- 近い物: 背の無い小さな腰掛けは `props/stool`。二人分の幅の長椅子は `props/settle`（動かせない）

| 値 | 姿 |
| --- | --- |
| `back`: `upright`（初めの値）、`across`、`board` | 縦の桟、横の桟2本、一枚板 |
| `back`: `hoop`、`padded`、`none` | 上が丸い曲げ木に桟、布張り、背が無い |
| `arms`: `none`（初めの値）、`wood`、`padded` | 肘掛けなし、木の肘掛け、布を巻いた肘掛け |
| `stands`: `rungs`（初めの値）、`splayed` | 貫のある脚、開いた脚 |
| `stands`: `panels`、`runners` | 両側の板、黒い金属の枠 |
| `top`: `board`（初めの値）、`slats` | 一枚板、すき間のあるすのこの座面 |
| `top`: `woven`、`padded` | 編んだ薄茶の座面、灰色の布張り |

色だけの値: `wood`、`cover`、`base`（`stands` が `runners` のときの金属）。

肘掛け椅子に腰かけた人が、立っている聞き手に昔話をする台本。このまま動く。

```json
{ "format": 2, "title": "肘掛け椅子の昔話", "seed": 1,
  "stages": {"heya": {"name": "書斎", "like": "room", "values": {"table": "none"}}},
  "cast": [{"id": "gran", "name": "おじいさん", "person": {"seed": 5, "sex": 1, "age": 72, "costume": "gaslight.gentleman"}},
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}}],
  "props": [{"id": "chair", "name": "肘掛け椅子", "prop": "chair", "values": {"arms": "wood", "back": "hoop", "wood": "walnut"}}],
  "scenes": [{ "id": "s1", "title": "書斎", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"gran": "by-the-window", "chair": "by-the-window", "ann": "floor-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "gran", "with": "ann", "size": "whole"}, {"id": "e2", "do": "sit", "who": "gran", "on": "chair"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "gran", "size": "whole"}, {"id": "e4", "do": "say", "who": "gran", "text": "あれは、雪の深い冬のことだった。"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "gran", "with": "ann", "size": "whole"}, {"id": "e6", "do": "say", "who": "ann", "text": "それで、どうなったの。"}]}] }] }
```

- 食卓の椅子にする: `chair` の `values` を `{ "back": "across" }` にする

<!-- 確かめた版 2-398145 -->
