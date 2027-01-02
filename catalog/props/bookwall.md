# 学会の本棚と肖像画（窓の両脇の壁の家具と、窓の上の金の飾り）

窓の左右に本の詰まった木の本棚2本、その外側に金の額の肖像画2枚、窓の上に金色の花飾り。合わせた幅7.44 m、高さ2.93 m。棚の裏は無地の茶の板。学会の部屋の図で、肖像は特定の人ではない簡単な絵。

- 使える所: JSON の台本
- 別名: 本棚の壁、書棚、図書室、書斎、蔵書、肖像画、額縁の絵、学会、王立協会、大学の部屋、会議の部屋、library wall、bookshelves、portraits
- 向く: 王立協会の部屋で会員が手紙を読む場面の背景、学会らしい部屋を引きで見せる画
- 向かない: 本を抜き出す、肖像の人物を見分ける場面（置くだけ）。1本の本棚は `props/bookcase`
- 置き方: 窓が1つ、幅9 m以上の `stages/room` の `by-the-window`（例は9×8 m）。人は `floor-middle-beside` などに置く。幅7 mでは肖像が横の壁にかかる
- 撮り方: 壁の物を狙う引きで肖像まで入る。全身の寄りは右の肖像が切れることがある。壁の物を狙う接写は窓と棚の端だけ
- 注意: 広場など壁の無い所では、棚の裏の板が見える

会員が本棚の並ぶ部屋で手紙を読もうと言う台本。このまま動く。

```json
{ "format": 2, "title": "王立協会の部屋", "seed": 1,
  "stages": {"london": {"name": "王立協会の部屋", "like": "room", "values": {"style": "western", "windowStuff": "walnut", "trimStuff": "walnut", "doorStuff": "walnut", "window": "casement", "windowHigh": 1.7, "windowWide": 1.3, "windowLow": 0.9, "windows": 1, "sun": "left", "beams": "beams", "crown": "no", "switch": "none", "lamp": "candles", "lamps": 1, "table": "none", "wide": 9, "deep": 8, "high": 3.6, "floorStuff": "dark-floor", "wallStuff": "sage-wall", "dado": "timber-wall", "dadoHigh": 1.2, "rug": "persian"}}},
  "cast": [{"id": "fellow", "name": "協会の人", "person": {"seed": 1650, "sex": 1, "age": 38, "wear": {"top": "shirtVest", "over": "frockCoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "slung": "none", "glasses": "none", "overColour": "#53504a", "topColour": "#e6e0d0", "bottomColour": "#5b4a38"}, "hair": {"kind": "longWaves", "hat": "none"}, "look": {"skin": 0.12, "warmth": 0.1, "hair": "darkBrown", "beard": "none"}, "portrait": true, "origin": {"white": 1}}}],
  "props": [{"id": "wall", "name": "王立協会の部屋の壁", "prop": "bookwall"}],
  "scenes": [{ "id": "s1", "title": "王立協会の部屋", "stage": "london", "time": "day", "seen": "as-film", "begins": {"at": {"wall": "by-the-window", "fellow": "floor-middle-beside"}},
    "beats": [
      {"id": "b1", "events": [{"do": "shot", "on": "wall", "size": "far", "id": "e1"}, {"do": "wait", "long": "long", "id": "e2"}]},
      {"id": "b2", "events": [{"do": "shot", "on": "fellow", "size": "whole", "id": "e3"}, {"do": "say", "who": "fellow", "text": "手紙を、読みましょう。", "id": "e4"}]},
      {"id": "b3", "events": [{"do": "shot", "on": "fellow", "size": "chest", "id": "e5"}, {"do": "wait", "long": "long", "id": "e6"}]}] }] }
```

<!-- 確かめた版 2-aab939 -->
