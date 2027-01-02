# 中国の水郷（白い石の太鼓橋と苫舟）

瓦屋根の町家の間を水路が流れ、彫った柱の欄干が付く白い石の太鼓橋が架かる。敷石の岸に若葉の木と植木鉢、板の腰掛けがあり、丸い苫を掛けた黒い舟が浮かぶ。中国南部の昔の水辺の町を思わせる作り物。

- 使える所: JSON の台本
- 別名: 水郷、水郷古鎮、中国の古い町、江南、蘇州風の町、白い石橋、拱橋、烏篷船、篷船の水路、アジアの水の町、中国旅行の街並み、water town、Chinese canal
- 向く: 旅人が石橋の上で連れと会い、黒い舟を見て話す場面。橋の下を苫舟が通るのを見せる場面
- 向かない: 舟に乗り込んで進む場面（舟の立ち位置は舟だけが使う。舟の座席は `stages/boat-seat`）
- 置き方: 橋の上は `mid-bridge`・`mid-bridge-beside`、橋へ来る人は `left-bank`。舟は `upriver` に置いて手前へ流す
- 人の後ろ: 胸までの寄りでは瓦屋根の町家と若葉、橋の白い柱が後ろに入る
- 撮り方: 水面近くからの `low-over-the-water` で、太鼓橋の全体と橋の上の二人、下の舟が一度に入る
- 季節: ふつうは4月。値 `season` を `autumn` にすると、かえでが赤くなる。`winter` で葉が落ちる
- 近い物: 赤い木の橋の日本の堀は `stages/edo-canal`、イタリア風の運河の町は `stages/venice`、灰色の石橋は `stages/stone-bridge`

橋の上で二人が会い、苫舟が下をくぐる台本。このまま動く。

```json
{ "format": 2, "title": "水郷の石橋", "seed": 1,
  "cast": [
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": -1, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.smart"}}],
  "props": [
    {"id": "ship", "name": "舟", "prop": "boat", "values": {"kind": "sampan"}}],
  "scenes": [{ "id": "s1", "title": "水郷の石橋", "stage": "water-town", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "mid-bridge", "ben": "left-bank", "ship": "upriver"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "ben", "to": "mid-bridge-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "ann", "size": "chest"},
        {"id": "e4", "do": "look", "who": "ann", "at": "ben"},
        {"id": "e5", "do": "say", "who": "ann", "text": "あの黒い舟に、乗ってみたい。"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "shot": "low-over-the-water"},
        {"id": "e7", "do": "drift", "what": "ship", "along": "towards-us"} ] } ] }] }
```

<!-- 確かめた版 2-47ed73 -->
