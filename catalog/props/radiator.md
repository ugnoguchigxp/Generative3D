# カップを鎖と錠でつないだ暖房器（ラジエーター）

白い縦すじの暖房器の上の板にカップが載り、カップから垂れた鎖が横の銅色の管に南京錠で留めてある。
管には赤い丸ハンドルが付く。高さは約0.87 m。チューリングがカップを鎖でつないだという話のための小道具。

- 使える所: JSON の台本
- 別名: 暖房器、暖房、ラジエーター、ヒーター、放熱器、暖房のパイプ、配管、鎖につないだカップ、南京錠、盗難よけ、マグカップ、職場、チューリングのカップ、radiator、heater
- 向く: 職場で、カップが鎖でつないであるのに人が気づく場面
- 向かない: カップを手に取って飲む場面（持てない）。飲むなら `props/mug`
- 置き方: `stages/room`（机を無し（値 table を none）、幅6.6・奥行き5・高さ2.6）の `floor-middle` に置き、人は `floor-middle-beside`
- 撮り方: 人と一緒の全身で両方が入る。物を狙う胸までの寄りで、カップ、鎖、錠が見える

人が、鎖でつないだカップに気づく台本。このまま動く。

```json
{ "format": 2, "title": "鎖でつないだカップ", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"table": "none", "wide": 6.6, "deep": 5, "high": 2.6}}},
  "cast": [{"id": "ann", "name": "道子", "person": {"seed": 3, "sex": 0, "age": 30, "costume": "gaslight"}}],
  "props": [{"id": "it", "name": "暖房器とカップ", "prop": "radiator"}],
  "scenes": [{ "id": "s1", "title": "鎖でつないだカップ", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "floor-middle-beside", "it": "floor-middle"}, "faces": {"ann": "it"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "whole", "with": "it"}, {"id": "e2", "do": "say", "who": "ann", "text": "カップが、鎖でつないである。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "chest"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-113edc -->
