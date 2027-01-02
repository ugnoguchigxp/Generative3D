# 洋式の便器（タンク付きで、ふたを上げた水洗トイレ）

背にタンクが付いた白い洋式の便器で、ふたは上がっている。高さは約90 cm、座面は約42 cm。今の住まいにある形で、平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 便器、トイレ、お手洗い、便所、洋式トイレ、水洗トイレ、厠、腰かけ便器、衛生陶器、住宅設備、toilet、WC、lavatory
- 向く: 服を着たまま座る、腰かけて考える場面。住まいの道具の話で、便器を見せて語る画
- 向かない: 水を流す、ふたを閉める、持ち運ぶ場面（動かない）。仕切りのある個室の舞台は無い
- 置き方: `stages/room`（机を無し（値 table を none）、幅4.6 m・奥行き4 m）の `floor-middle` に始めから置く。人は `inside-door` から歩いて来て座れる
- 撮り方: 向きを指定しない寄りで、座った人は横向きに映り、膝と胸の寄りで顔が見える。歩いて来る組は、人と便器を一緒の全身で撮る
- 近い物: 運んで置ける丸い腰掛けは `props/stool`

`stuff` は白い陶器、せっ器、鋼を選べるが、見た目はほとんど同じ。

人が歩いて来て便器に腰かけ、考えを口にして立つ台本。このまま動く。

```json
{ "format": 2, "title": "腰かけて考える", "seed": 1,
  "stages": {"r": {"name": "部屋", "like": "room", "values": {"style": "western", "table": "none", "wide": 4.6, "deep": 4, "high": 2.5, "windows": 1, "floorStuff": "clay-pavers"}}},
  "cast": [{"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}],
  "props": [{"id": "toilet", "name": "便器", "prop": "toilet"}],
  "scenes": [{ "id": "s1", "title": "腰かけて考える", "stage": "r", "time": "day", "seen": "as-film",
    "begins": {"at": {"toilet": "floor-middle", "ben": "inside-door"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ben", "size": "whole", "with": "toilet"}, {"id": "e2", "do": "walk", "who": "ben", "to": "floor-middle"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ben", "size": "whole", "with": "toilet"}, {"id": "e4", "do": "sit", "who": "ben", "on": "toilet"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ben", "size": "knees"}, {"id": "e6", "do": "say", "who": "ben", "text": "ここで座っていると、いい考えが浮かびます。"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ben", "size": "chest"}, {"id": "e8", "do": "say", "who": "ben", "text": "さて、続きを考えましょう。"}]},
      {"id": "b5", "events": [{"id": "e9", "do": "shot", "on": "ben", "size": "whole", "with": "toilet"}, {"id": "e10", "do": "stand", "who": "ben"}]} ] }] }
```

- 初めから座らせる: 人を `floor-middle` に置き、場面の最初の組に `{ "do": "sit", "who": "ben", "on": "toilet", "already": true }` を書く

<!-- 確かめた版 1-0046e7 -->
