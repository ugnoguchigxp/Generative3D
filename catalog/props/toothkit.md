# 歯医者の道具箱（歯の印の平たい鞄）

こげ茶の蓋に白い歯の形の印、角に真鍮の金具、横に取っ手がある平たい箱。閉じたまま。幅0.36 m の、小さい鞄ほど。19世紀の歯医者の話のための物で、歯の印は図のための作り。

- 使える所: JSON の台本
- 別名: 道具箱、歯医者の道具入れ、歯科の道具箱、歯医者の鞄、往診鞄、平たい箱、ケース、手提げ鞄、借りた道具、医療の道具、toothkit、dentist's case、dental kit、instrument box、medical case
- 向く: 歯医者が借りた道具を返しに来て、机に置く場面
- 向かない: 蓋を開けて中の道具を見せる場面。蓋は開かない
- 置き方: `stages/room` で人に持たせ、`table-middle` に置く。床にも置ける
- 撮り方: 机に置く所は全身を狙う寄りで2人と箱と机が入る。箱を狙った膝までの寄りは箱が大きくなるが、人の顔は切れる
- 近い物: 蓋が開く箱は `props/chest`

ウェルズが道具箱を運んできて机に置く台本。

```json
{ "format": 2, "title": "道具箱を返しに来る", "seed": 1,
  "stages": {"office": {"name": "モートンの診療所", "like": "room", "values": {"style": "western", "switch": "none", "lamp": "candles", "window": "grid", "outside": "yard", "season": "autumn", "wide": 7, "deep": 5, "high": 3.2, "windows": 2, "wallStuff": "cream-wall", "floorStuff": "herring-floor", "lamps": 1}}},
  "cast": [{"id": "wells", "name": "ウェルズ", "person": {"seed": 18440, "sex": 1, "age": 29, "costume": "gaslight.gentleman"}}, {"id": "morton", "name": "モートン", "person": {"seed": 3, "sex": 1, "age": 30, "costume": "gaslight.gentleman"}}],
  "props": [{"id": "kit", "name": "歯医者の道具箱", "prop": "toothkit"}],
  "scenes": [{ "id": "s1", "title": "道具箱を返しに来る", "stage": "office", "time": "day", "seen": "as-film", "begins": {"at": {"wells": "behind-table", "kit": "wells", "morton": "behind-table-beside"}, "faces": {"morton": "wells", "wells": "morton"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "wells", "size": "whole", "with": "morton"}, {"id": "e2", "do": "putDown", "who": "wells", "what": "kit", "at": "table-middle"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "kit", "size": "knees", "how": "push-in"}, {"id": "e4", "do": "wait", "long": "long"}]}] }] }
```

<!-- 確かめた版 1-5c0599 -->
