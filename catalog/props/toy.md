# 片手のおもちゃ（ぬいぐるみ・木の車・折り鶴・けん玉・こま・さいころ）

子どもが片手で持つおもちゃを一つ。値 `kind` で選び、初めは灰色のうさぎのぬいぐるみ。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: おもちゃ、玩具、ぬいぐるみ、うさぎ、ミニカー、木の車、汽車、木の電車、折り鶴、折り紙の鶴、けん玉、こま、独楽、さいころ、サイコロ、ダイス、プレゼント、toy、rabbit、kendama、dice
- 向く: 大人が子どもにぬいぐるみを見せて手渡し、子どもが机に置く場面
- 向かない: こまを回す、けん玉で遊ぶ、さいころを振る、車を走らせる場面。持つ、見せる、渡す、置くだけ
- 向かない: ボールを持つなら `props/armful` の `ball`
- 置き方: `stages/room` で渡す人は `behind-table`、受ける人は `behind-table-beside`、置く所は `table-middle`
- 撮り方: うさぎは手の中でも見える。ほかは指に隠れるので、置いてから物を高く（`high`）接写する
- 近い物: 抱く赤ん坊は `props/baby`

| `kind` | 姿 |
| --- | --- |
| `rabbit`（初め） | うさぎのぬいぐるみ。灰色で耳の内が桃色。高さ約22 cm |
| `car` | 木の車（ミニカー）。白木の車体 |
| `train` | 木の汽車（電車）。緑の車体に木の車輪 |
| `paper-crane` | 折り鶴。赤茶の折り紙 |
| `kendama` | けん玉。赤い玉と白木の持ち手 |
| `top` | こま。白木で縁が赤く、倒れて置かれる |
| `dice` | さいころ（ダイス）2個。寄ってもごく小さい |

大人が子どもにうさぎのぬいぐるみを手渡し、子どもが机に置く台本。このまま動く。

```json
{ "format": 2, "title": "ぬいぐるみをあげる", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room"}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "kid", "name": "ユイ", "person": {"seed": 3, "sex": 0, "age": 6, "costume": "today.everyday"}}],
  "props": [{"id": "toy", "name": "うさぎのぬいぐるみ", "prop": "toy"}],
  "scenes": [{ "id": "s1", "title": "ぬいぐるみをあげる", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "behind-table", "kid": "behind-table-beside", "toy": "ann"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e2", "do": "use", "who": "ann", "what": "toy", "how": "show", "on": "kid"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "toy", "size": "close"}, {"id": "e4", "do": "say", "who": "ann", "text": "うさぎさんよ。"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "knees", "with": "kid"}, {"id": "e6", "do": "give", "who": "ann", "what": "toy", "to": "kid"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "kid", "size": "knees"}, {"id": "e8", "do": "putDown", "who": "kid", "what": "toy", "at": "table-middle"}]},
      {"id": "b5", "events": [{"id": "e9", "do": "shot", "on": "toy", "size": "close", "height": "high"}, {"id": "e10", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-d10137 -->
