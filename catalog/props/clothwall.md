# 布屋の棚（窓の両脇に置く、反物を積んだ壁の棚）

窓の左右に分かれた茶色の木の棚2本に、巻いた反物と畳んだ布が色ごとに積まれている。合わせた幅は5.44 m、高さ2.23 m。裏は無地の茶の板。レーウェンフックが布を商った17世紀デルフトの店の図。

- 使える所: JSON の台本
- 別名: 布の棚、反物の棚、仕立て屋、生地屋、布地屋、服地の店、呉服屋、店の棚、商店、問屋、陳列棚、デルフト、fabric shop shelves、draper、cloth rolls
- 向く: 布屋の主人が店の中で話す場面、窓の両脇の反物を見せて店だと分からせる引きの画
- 向かない: 布を取り出す、売る場面（置くだけ）。机に広げた布や物差しは `props/clothtable`
- 置き方: 窓が1つの `stages/room` の `by-the-window`。人は棚の所に立てないので `floor-middle-beside` などに置く（例は幅9×奥行き7 m）
- 撮り方: 棚を狙う引きか全身で左右の棚が入る。棚を狙う接写は窓と棚の端だけになる。人を狙う全身の寄りなら片側の棚が背景に残る
- 注意: 広場など壁の無い所では、棚が2本立ち、裏の板が見える

布屋が棚を背に声をかける台本。このまま動く。

```json
{ "format": 2, "title": "布の店", "seed": 1,
  "stages": {"shop": {"name": "布の店", "like": "room", "values": {"style": "western", "windowStuff": "walnut", "trimStuff": "walnut", "doorStuff": "walnut", "window": "casement", "windowHigh": 1.7, "windowWide": 1.3, "windowLow": 0.9, "windows": 1, "sun": "left", "beams": "beams", "crown": "no", "switch": "none", "lamp": "candles", "lamps": 1, "table": "none", "wide": 9, "deep": 7, "high": 3.2, "floorStuff": "oak-floor", "wallStuff": "cream-wall", "dado": "boarded-wall", "dadoHigh": 1}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 44, "wear": {"top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "slung": "none", "glasses": "none", "overColour": "#8f6237", "topColour": "#e6e0d0", "bottomColour": "#5b4a38"}, "hair": {"kind": "bigCurls", "hat": "none"}, "look": {"skin": 0.12, "warmth": 0.1, "hair": "brown", "beard": "none"}, "portrait": true, "origin": {"white": 1}}}],
  "props": [{"id": "wall", "name": "布の店の壁", "prop": "clothwall"}],
  "scenes": [{ "id": "s1", "title": "布の店", "stage": "shop", "time": "day", "seen": "as-film", "begins": {"at": {"wall": "by-the-window", "antoni": "floor-middle-beside"}},
    "beats": [
      {"id": "b1", "events": [{"do": "shot", "on": "wall", "size": "far", "id": "e1"}, {"do": "wait", "long": "long", "id": "e2"}]},
      {"id": "b2", "events": [{"do": "shot", "on": "antoni", "size": "whole", "id": "e3"}, {"do": "say", "who": "antoni", "text": "この布を、ご覧ください。", "id": "e4"}]},
      {"id": "b3", "events": [{"do": "shot", "on": "antoni", "size": "chest", "id": "e5"}, {"do": "wait", "long": "long", "id": "e6"}]}] }] }
```

<!-- 確かめた版 1-75f9d1 -->
