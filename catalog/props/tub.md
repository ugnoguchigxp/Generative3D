# たらい（手や物を洗う、板を張った浅い木の桶）

縦の板を二本のたがで締めた、丸くて低い木の桶。水を張ると青灰色の水面が見え、洗濯物を入れると白と紺の布が重なる。大人が両手で抱えて運べる大きさ。簡素な絵柄で、電気の無い時代の暮らしに合う。

- 使える所: JSON の台本
- 別名: たらい、盥、桶、おけ、洗い桶、手桶、手洗い桶、洗面器、洗濯だらい、木桶、水桶、水くみ桶、足洗いの桶、水の入った器、tub、washtub、washbasin
- 向く: 洗濯物（`props/laundry`）を持った人が、水を張ったたらいでこすって洗う。医者や働く人が手を洗う。水の入ったたらいを抱えて運ぶ
- 向かない: 人が入る風呂桶（直径は0.4 m まで。湯のあふれる風呂は `props/brimwater`）。ふたをした酒や水の樽は `props/barrel`、魚が泳ぐ桶は `props/fishtub`
- 置き方: 使う人と同じ立ち位置の床か、机の真ん中の置き場に置く。丸いので向きは選ばない。洗う人は深くかがむ
- 水: どちらの姿も水を張れて、そのまま洗える。場面の初めに `full` にしておく。空のままでは洗えず、場面の途中で水は入らない
- 撮り方: 水面や中身は胸までの寄りで上から見下ろす。洗う所と取り上げる所は人と桶を全身で、抱えた姿は膝上で撮る
- 大きさ: 値 `wide` を0.28、`side` を0.32 にすると、幅より背の高い、水くみの深い桶になる。`hoops` と `wood` は色の違い

| 値 `holds` | 姿 |
| --- | --- |
| `nothing` | 空の桶 |
| `washing` | 白と紺の布が重なり、1枚がふちから外へ垂れる |

人が机の水を張ったたらいで手を洗う台本。このまま動く。

```json
{ "format": 2, "title": "手を洗う", "seed": 1,
  "stages": { "heya": { "name": "部屋", "like": "room", "values": { "style": "western" } } },
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } }],
  "props": [{ "id": "tub", "name": "たらい", "prop": "tub" }],
  "scenes": [{ "id": "s1", "title": "部屋", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": { "at": { "ann": "behind-table", "tub": "table-middle" }, "are": { "tub": "full" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "tub", "size": "chest", "height": "above" }, { "id": "e2", "do": "wait", "long": "long" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "ann", "with": "tub", "size": "whole" }, { "id": "e4", "do": "use", "who": "ann", "what": "tub", "how": "wash" }] }] }] }
```

- 抱えて持ち上げる: `e4` を `{ "id": "e4", "do": "pickUp", "who": "ann", "what": "tub" }` にする

<!-- 確かめた版 1-0f0d4c -->
