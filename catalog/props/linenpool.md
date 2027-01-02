# 布の上の水の一滴とコショウの器（しまの布・ガラス板・黒コショウの水の模型）

青いしま模様の布の台に、薄緑の枠のガラス板と浅い器が載る。ガラス板では水の一滴が黄色い糸の上に盛り上がり、器には黒いコショウが三粒ある。
大きく作った模型で幅64 cm。17世紀オランダの布商レーウェンフックの顕微鏡の話の図で、色や器は作り物。動かない、面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 一滴、水滴、しずく、水の一滴、コショウ水、黒コショウ、胡椒の水、しまの布、ガラス板、観察の試料、拡大模型、レーウェンフック、微生物、water drop、pepper water
- 向く: 昔の学者が机の上の一滴とコショウの水を指し、観察の話を始める場面。上から寄って、一滴の下の糸が大きく見えるのを見せる画
- 向かない: 水の中の生き物が泳ぐ所を見せる場面（この物は動かない）。のぞいた視野は `props/pepperview`
- 置き方: `stages/room` の机の置き場 `table-middle`、人は `behind-table`。床の `floor-middle` にも置ける
- 撮り方: 上からの胸までの寄りで全体がほぼ入る。上からの接写は器と一滴が画面を占め、端が切れる
- 近い物: コショウを入れた水の鉢だけなら `props/pepperbowl`

レーウェンフックが机の一滴とコショウの水を見せる台本。

```json
{ "format": 2, "title": "布の上の一滴", "seed": 1,
  "stages": {"study": {"name": "書斎", "like": "room", "values": {"table": "wood", "windows": 1, "sun": "left", "window": "casement", "wallStuff": "cream-wall"}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 54, "origin": {"white": 1}, "hair": {"kind": "bigCurls", "hat": "none"}, "look": {"skin": 0.12, "warmth": 0.1, "hair": "brown", "beard": "none"}, "wear": {"necklace": "cravat", "top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "topColour": "#e6e0d0", "overColour": "#8f6237", "bottomColour": "#5b4a38", "slung": "none"}}}],
  "props": [{"id": "it", "name": "布の上の一滴", "prop": "linenpool"}],
  "scenes": [{ "id": "s1", "title": "書斎", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"antoni": "behind-table", "it": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "antoni", "with": "it", "size": "knees"}, {"id": "e2", "do": "narrate", "text": "この一滴と、コショウの水を見てください。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "chest", "height": "above"}, {"id": "e4", "do": "narrate", "text": "一滴の下には、しまの布があります。"}, {"id": "e5", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "it", "size": "close", "height": "above"}, {"id": "e7", "do": "wait", "long": "long"}]},
      {"id": "b4", "events": [{"id": "e8", "do": "shot", "on": "antoni", "with": "it", "from": "front", "size": "knees"}, {"id": "e9", "do": "say", "who": "antoni", "text": "どうぞ、よく見てください。"}]} ] }] }
```

<!-- 確かめた版 1-c657d0 -->
