# 天秤と一ポンドの重り、ナイフを載せた法廷の卓（はかり）

暗い色の布を床まで掛けた丸い小卓に、真鍮色の天秤とナイフが載る。天秤は片方の皿に黒い重りがあり、傾いている。
全体の高さは約1.15 m。「ヴェニスの商人」の肉一ポンドの裁判のための、簡素な絵柄の小道具。

- 使える所: JSON の台本
- 別名: 天秤、てんびん、はかり、秤、計量器、分銅、おもり、法廷、裁判、正義、公平、ナイフの載った台、肉一ポンド、ヴェニスの商人、シャイロック、重さをはかる、scales、balance、court
- 向く: 裁き手が、天秤とナイフの前で肉一ポンドの裁判を言い渡す場面
- 向かない: 皿に物を載せて重さをはかる動きの場面（置いてあるだけで、持てず使えない）
- 置き方: `stages/room`（机を無し（値 table を none）、幅8・奥行き7）の `floor-middle` に置き、人は `floor-middle-beside`
- 撮り方: 人と一緒の全身で両方が入る。物を狙う胸までの寄りで、皿とナイフと卓が大きく映る
- 近い物: `props/waterbeam` は、左右の重さを比べて傾きが変わる図

裁き手が天秤の横で肉の重さを言う台本。このまま動く。

```json
{ "format": 2, "title": "法廷の天秤", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"table": "none", "wide": 8, "deep": 7}}},
  "cast": [{"id": "ann", "name": "裁き手", "person": {"seed": 5, "sex": 1, "age": 45, "costume": "medieval"}}],
  "props": [{"id": "it", "name": "天秤の台", "prop": "scales"}],
  "scenes": [{ "id": "s1", "title": "法廷の天秤", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "floor-middle-beside", "it": "floor-middle"}, "faces": {"ann": "it"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "whole", "with": "it"}, {"id": "e2", "do": "say", "who": "ann", "text": "肉を、きっかり一ポンド。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "chest"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-a3170a -->
