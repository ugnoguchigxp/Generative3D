# 銀のメダルの贈り物（黒い小箱のメダル、金色の袋、詩の紙）

紺の内張りの黒い小箱に、かつらの男の横顔の銀のメダルが立てかけてある。横に赤紫のひものついた金色の袋と、詩の代わりの横線の紙。幅0.44 mほどで動かない。元の話は、レーウェンフックが大学から贈られたメダル。

- 使える所: JSON の台本
- 別名: メダル、銀のメダル、記念メダル、勲章、表彰の品、贈り物、褒美、横顔のメダル、金の袋、巾着、レーウェンフック、medal、silver medal、award
- 向く: 老学者が机に届いた贈り物を前に喜ぶ場面、メダルの横顔を大写しにする場面
- 向かない: 首に掛ける、手に取る、裏面を見せる場面（置くだけで、裏に絵は無い）。顕微鏡の道具は `props/lenscabinet`
- 置き方: `stages/room` の机で、人もメダルも `behind-table`。人は腰掛けさせる（例）
- 撮り方: メダルへの寄り（指定なし）で横顔と袋と紙が入る。真上からはメダルが薄くつぶれる。話す顔と品は、人を狙う `front` の胸までの寄り（高め）で入る
- 注意: 文字は点で、本当に読める字ではない

老人が腰掛けて贈り物を眺め、メダルが自分の横顔だと話す台本。このまま動く。

```json
{ "format": 2, "title": "おくり物のメダル", "seed": 1,
  "stages": {"study": {"name": "仕事部屋", "like": "room", "values": {"style": "western", "windowStuff": "walnut", "trimStuff": "walnut", "doorStuff": "walnut", "window": "casement", "windowHigh": 1.7, "windowWide": 1.3, "windowLow": 0.9, "windows": 1, "sun": "left", "beams": "beams", "crown": "no", "switch": "none", "lamp": "candles", "lamps": 1, "table": "four", "wide": 7, "deep": 7, "high": 3, "floorStuff": "checked-floor", "wallStuff": "cream-wall", "dado": "tiled-wall", "dadoHigh": 0.6}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 83, "wear": {"top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "slung": "none", "glasses": "none", "overColour": "#8f6237", "topColour": "#e6e0d0", "bottomColour": "#5b4a38"}, "hair": {"kind": "bigCurls", "hat": "none", "grey": 0.8}, "look": {"skin": 0.12, "warmth": 0.1, "hair": "brown", "beard": "none"}, "portrait": true, "origin": {"white": 1}}}],
  "props": [{"id": "medal", "name": "銀のメダル", "prop": "silvermedal"}],
  "scenes": [{ "id": "s1", "title": "おくり物のメダル", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"antoni": "behind-table", "medal": "behind-table"}, "faces": {"antoni": "medal"}},
    "beats": [
      {"id": "b1", "events": [{"do": "shot", "on": "antoni", "size": "knees", "with": "medal", "from": "front", "id": "e301"}, {"do": "sit", "who": "antoni", "on": "table-seat", "already": true, "id": "e302"}, {"do": "wait", "long": "long", "id": "e303"}]},
      {"id": "b2", "events": [{"do": "shot", "on": "medal", "size": "close", "id": "e4"}, {"do": "wait", "long": "long", "id": "e5"}]},
      {"id": "b3", "events": [{"do": "shot", "on": "antoni", "size": "chest", "with": "medal", "from": "front", "height": "high", "id": "e304"}, {"do": "feel", "who": "antoni", "mood": "glad", "id": "e305"}, {"do": "say", "who": "antoni", "text": "わたしの横顔の、メダルです。", "id": "e306"}]}] }] }
```

<!-- 確かめた版 1-34e39c -->
