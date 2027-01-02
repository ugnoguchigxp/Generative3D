# 実験の部屋の棚（びん、つぼ、本、磁石がならぶ開いた棚）

こげ茶の木の開いた棚に、色ちがいのガラスびん、つぼ、本、赤と青の棒磁石、ろうそく、針金の巻き、箱が段ごとにならぶ。裏は無地の板。
高さ2 m、幅1.75 mで人の背より高い。1820年ごろの実験の部屋を見せる、面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 棚、薬品棚、実験の棚、実験道具の棚、戸の無い棚、びんの棚、実験室、研究室、仕事部屋、化学者の部屋、ファラデー、laboratory shelf、shelves
- 向く: 実験の部屋で、学者が机の後ろに立ち、壁ぎわの棚を見せながら道具の話をする場面。化学者の仕事部屋の背景
- 向かない: びんや磁石を棚から取る場面（取り出せない）。本だけが並ぶ書斎の本棚は `props/bookcase`
- 置き方: `stages/room`（幅8.4 m、奥行き6.6 m、高さ3.3 m）の `by-the-window` に置き、人（`behind-table`）のほうへ向ける
- 撮り方: 棚を狙う膝までの寄りか、人を狙う全身の寄りに棚を一緒に入れる。棚を狙う胸までの寄りと接写は一部だけになる
- 注意: 向きを人にしないと、裏の無地の板が映ることがある

実験の部屋で、学者が壁ぎわの棚を背に話す台本。このまま動く。

```json
{ "format": 2, "title": "実験の棚", "seed": 1,
  "stages": {"lab": {"name": "実験の部屋", "like": "room", "values": {"style": "western", "wide": 8.4, "deep": 6.6, "high": 3.3, "table": "four", "switch": "none", "lamp": "candles", "windowLow": 2.15, "windowHigh": 0.85}}},
  "cast": [{"id": "ann", "name": "学者", "person": {"seed": 1795, "sex": 1, "age": 29, "wear": {"top": "shirtVest", "over": "frockCoat", "bottom": "straight", "shoes": "leather", "overColour": "#3d4a52", "topColour": "#e8e2d4", "bottomColour": "#4a4640"}}}],
  "props": [{"id": "it", "name": "棚", "prop": "labshelf"}],
  "scenes": [{ "id": "s1", "title": "実験の棚", "stage": "lab", "time": "day", "seen": "as-film",
    "begins": { "at": {"ann": "behind-table", "it": "by-the-window"}, "faces": {"it": "ann"} },
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "it", "size": "whole"},
        {"id": "e2", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "ann", "size": "whole", "with": "it"},
        {"id": "e4", "do": "say", "who": "ann", "text": "びんも針金も、この棚にそろえてある。"}] },
      { "id": "b3", "events": [
        {"id": "e5", "do": "shot", "on": "it", "size": "knees"},
        {"id": "e6", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-f268ec -->
