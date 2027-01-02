# オランダの地図と青い皿の棚（窓の両脇の壁の家具）

窓の左に巻き軸の地図と、本と地球儀を載せた低い箱。右に戸棚と青い壺3つ、上の板に青と白の皿4枚。合わせた幅5.40 m、高さ2.32 m。裏は無地。17世紀オランダの家の壁の図で、地図は町を四角で示した簡単な絵。

- 使える所: JSON の台本
- 別名: 地図の壁、掛け地図、古地図、オランダの地図、地球儀、戸棚、食器棚、デルフト焼、青い皿、飾り皿、書斎、仕事部屋、wall map、delftware
- 向く: 17世紀オランダの学者や商人の仕事部屋を引きで見せる場面、皿の棚を背に人が話す場面
- 向かない: 地図を指して地名を読む場面（字は無い）。机に広げる地図は `props/tablechart`
- 置き方: 窓が1つの `stages/room` の `by-the-window`。人はそこに立てないので `floor-middle-beside` などに置く（例は幅7×奥行き7 m）
- 撮り方: 壁の物を狙う引きで左右が入る。壁の物を狙う接写は窓と箱の端だけになる。人を狙う全身の寄りなら皿の棚が背景に残る
- 注意: 広場など壁の無い所では、地図や皿の裏の無地が見える

仕事部屋の地図と皿の棚の前で、学者が話す台本。このまま動く。

```json
{ "format": 2, "title": "仕事部屋", "seed": 1,
  "stages": {"study": {"name": "仕事部屋", "like": "room", "values": {"style": "western", "windowStuff": "walnut", "trimStuff": "walnut", "doorStuff": "walnut", "window": "casement", "windowHigh": 1.7, "windowWide": 1.3, "windowLow": 0.9, "windows": 1, "sun": "left", "beams": "beams", "crown": "no", "switch": "none", "lamp": "candles", "lamps": 1, "table": "none", "wide": 7, "deep": 7, "high": 3, "floorStuff": "checked-floor", "wallStuff": "cream-wall", "dado": "tiled-wall", "dadoHigh": 0.6}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 44, "wear": {"top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "slung": "none", "glasses": "none", "overColour": "#8f6237", "topColour": "#e6e0d0", "bottomColour": "#5b4a38"}, "hair": {"kind": "bigCurls", "hat": "none"}, "look": {"skin": 0.12, "warmth": 0.1, "hair": "brown", "beard": "none"}, "portrait": true, "origin": {"white": 1}}}],
  "props": [{"id": "wall", "name": "仕事部屋の壁", "prop": "mapwall"}],
  "scenes": [{ "id": "s1", "title": "仕事部屋", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"wall": "by-the-window", "antoni": "floor-middle-beside"}},
    "beats": [
      {"id": "b1", "events": [{"do": "shot", "on": "wall", "size": "far", "id": "e1"}, {"do": "wait", "long": "long", "id": "e2"}]},
      {"id": "b2", "events": [{"do": "shot", "on": "antoni", "size": "whole", "id": "e3"}, {"do": "say", "who": "antoni", "text": "今日も、のぞいてみます。", "id": "e4"}]},
      {"id": "b3", "events": [{"do": "shot", "on": "antoni", "size": "chest", "id": "e5"}, {"do": "wait", "long": "long", "id": "e6"}]}] }] }
```

<!-- 確かめた版 1-1fe6ed -->
