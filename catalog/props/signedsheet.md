# 名前を署名して赤い印を押した証言の紙（1枚の宣誓書）

波線の文が9行並ぶ白い紙1枚で、下に大きな署名「B. Haan」と下線、右下に丸い赤い印がある。動かない。大きさは0.21×0.29 mほど。元の話は1677年、レーウェンフックの水を見た牧師ハーンの証言で、本文の波線は読めない図。

- 使える所: JSON の台本
- 別名: 証言の紙、証言書、署名入りの紙、署名、サイン、目撃者の証言、宣誓書、書類、文書、赤い封印、ハーン牧師、レーウェンフック、testimony、signed statement、document
- 向く: 証人が机の紙を見て「この目で見た」と話す場面、署名と赤い印を画面いっぱいに映す場面
- 向かない: 手に持って渡す、書き込む場面（置くだけ。手に持つ紙は `props/letter`）。名前を変えた証言（署名は B. Haan だけ）
- 置き方: `stages/room` の机の上（置き場所 `table-middle`）、人は `behind-table`。上から撮ると署名が正しい向きで読める
- 撮り方: 紙への寄りは高さを真上にする。高さを指定しない寄りは机の手前の縁に隠れる。人を狙うひざまでの寄り（紙と一緒、高め）で人と紙が入る
- 近い物: 八人分の紙を並べた物は `props/eightletters`

牧師が机の証言を前に話し、署名の大写しを挟む台本。このまま動く。

```json
{ "format": 2, "title": "名前を入れた証言", "seed": 1,
  "stages": {"study": {"name": "仕事部屋", "like": "room", "values": {"style": "western", "windowStuff": "walnut", "trimStuff": "walnut", "doorStuff": "walnut", "window": "casement", "windowHigh": 1.7, "windowWide": 1.3, "windowLow": 0.9, "windows": 1, "sun": "left", "beams": "beams", "crown": "no", "switch": "none", "lamp": "candles", "lamps": 1, "table": "four", "wide": 7, "deep": 7, "high": 3, "floorStuff": "checked-floor", "wallStuff": "cream-wall", "dado": "tiled-wall", "dadoHigh": 0.6}}},
  "cast": [{"id": "haan", "name": "ハーン牧師", "person": {"seed": 1640, "sex": 1, "age": 45, "wear": {"top": "shirtVest", "over": "frockCoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "slung": "none", "glasses": "none", "overColour": "#3a3833", "topColour": "#e6e0d0", "bottomColour": "#5b4a38"}, "hair": {"kind": "longWaves", "hat": "none"}, "look": {"skin": 0.12, "warmth": 0.1, "hair": "brown", "beard": "none"}, "portrait": true, "origin": {"white": 1}}}],
  "props": [{"id": "sheet", "name": "証言", "prop": "signedsheet"}],
  "scenes": [{ "id": "s1", "title": "名前を入れた証言", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"haan": "behind-table", "sheet": "table-middle"}, "faces": {"haan": "sheet"}},
    "beats": [
      {"id": "b1", "events": [{"do": "shot", "on": "haan", "size": "chest", "with": "sheet", "id": "e1"}, {"do": "look", "who": "haan", "at": "sheet", "id": "e2"}, {"do": "say", "who": "haan", "text": "わたしは、この目で見ました。", "id": "e3"}]},
      {"id": "b2", "events": [{"do": "shot", "on": "sheet", "size": "close", "height": "above", "id": "e4"}, {"do": "wait", "long": "long", "id": "e5"}]},
      {"id": "b3", "events": [{"do": "shot", "on": "haan", "size": "knees", "with": "sheet", "height": "high", "id": "e101"}, {"do": "say", "who": "haan", "text": "だから、名前を書きました。", "id": "e102"}]}] }] }
```

<!-- 確かめた版 3-b5379a -->
