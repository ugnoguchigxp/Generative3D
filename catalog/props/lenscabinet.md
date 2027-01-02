# 二十六の顕微鏡の箱（黒い漆の引き出し箱と、銀の顕微鏡が並ぶ小箱）

金の縁の黒い引き出し箱（5段で一番下が開いている）の前に、開いた小箱13個が2列に並び、銀の顕微鏡が2つずつ入る。右に一覧の紙。幅0.66 m、高さ0.19 mと小さい。元はレーウェンフックが王立協会に遺した顕微鏡の図で、顕微鏡は簡素な形。

- 使える所: JSON の台本
- 別名: 顕微鏡の箱、顕微鏡のコレクション、遺品、形見、寄贈品、遺産、引き出し箱、黒い箱、王立協会、レーウェンフック、二十六個、microscope cabinet、bequest、collection
- 向く: 王立協会に届いた遺品を会員が見て数に驚く場面、並んだ顕微鏡を大写しにする場面
- 向かない: 引き出しを開け閉めする、顕微鏡を取り出してのぞく場面（置くだけ。手に持つ顕微鏡は `props/silverlens`）
- 置き方: `stages/room` の机の中央（`table-middle`）。人は `floor-middle` に立たせる（例）
- 撮り方: 箱への寄り（指定なし）で全部が入る。人と一緒は、人を狙うひざまでの寄り（箱を一緒に、高め）
- 注意: 引きの絵で箱の左に見える薄い半円は、机の向こうの丸椅子の座面。暗い床では天板の奥の縁が見えにくく、机の上の物に見える

会員が机の遺品を見て数を話し、もう一度箱を大きく映す台本。このまま動く。

```json
{ "format": 2, "title": "黒い箱が届く", "seed": 1,
  "stages": {"london": {"name": "王立協会の部屋", "like": "room", "values": {"style": "western", "windowStuff": "walnut", "trimStuff": "walnut", "doorStuff": "walnut", "window": "casement", "windowHigh": 1.7, "windowWide": 1.3, "windowLow": 0.9, "windows": 1, "sun": "left", "beams": "beams", "crown": "no", "switch": "none", "lamp": "candles", "lamps": 1, "table": "four", "wide": 9, "deep": 8, "high": 3.6, "floorStuff": "dark-floor", "wallStuff": "sage-wall", "dado": "timber-wall", "dadoHigh": 1.2, "rug": "persian"}}},
  "cast": [{"id": "fellow", "name": "協会の人", "person": {"seed": 1650, "sex": 1, "age": 38, "wear": {"top": "shirtVest", "over": "frockCoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "slung": "none", "glasses": "none", "overColour": "#53504a", "topColour": "#e6e0d0", "bottomColour": "#5b4a38"}, "hair": {"kind": "longWaves", "hat": "none"}, "look": {"skin": 0.12, "warmth": 0.1, "hair": "darkBrown", "beard": "none"}, "portrait": true, "origin": {"white": 1}}}],
  "props": [{"id": "cabinet", "name": "顕微鏡の箱", "prop": "lenscabinet"}],
  "scenes": [{ "id": "s1", "title": "黒い箱が届く", "stage": "london", "time": "day", "seen": "as-film", "begins": {"at": {"cabinet": "table-middle", "fellow": "floor-middle"}, "faces": {"fellow": "inside-door"}},
    "beats": [
      {"id": "b1", "events": [{"do": "shot", "on": "cabinet", "size": "close", "id": "e201"}, {"do": "wait", "long": "long", "id": "e202"}]},
      {"id": "b2", "events": [{"do": "shot", "on": "fellow", "size": "knees", "with": "cabinet", "height": "high", "id": "e401"}, {"do": "look", "who": "fellow", "at": "cabinet", "id": "e402"}, {"do": "say", "who": "fellow", "text": "顕微鏡が、二十六もあります。", "id": "e403"}]},
      {"id": "b3", "events": [{"do": "shot", "on": "cabinet", "size": "chest", "height": "high", "how": "push-in", "id": "e203"}, {"do": "wait", "long": "long", "id": "e204"}]}] }] }
```

<!-- 確かめた版 2-d45885 -->
