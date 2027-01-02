# 古い本がぎっしり並ぶ書斎の本棚

こげ茶の木の背の高い棚に5段、赤・緑・青・茶の古い本が並び、ところどころに紙の束が寝かせて積んである。
高さ2.1 m、幅1.72 mで人の背より高い。本の背は黄色い帯があるだけの平らな色で、題字は無い。何も動かない。

- 使える所: JSON の台本
- 別名: 本棚、書棚、書架、蔵書、本、古書、書物、書類、紙の束、家具、書斎の家具、図書室、研究室、学者の部屋、bookcase、bookshelf、library shelves
- 向く: 19世紀の学者の書斎で、机の後ろの人が本棚を見ながら話す場面。壁ぎわの本棚で、調べ物の部屋らしさを出す背景
- 向かない: 棚から本を抜いて読む場面（本は取り出せない）。手に持つ本は `props/oldvolume`
- 置き方: `stages/room`（幅6.8 m、奥行き6 m、高さ3.2 m）の `by-the-window` に置き、見せたい人のほうへ向ける。棚は置いた所より向けた側へ約28 cm寄る
- 撮り方: 全身と膝までの寄りで棚の全部が入る。胸までの寄りは上が切れ、接写は本の背が並ぶ画になる
- 注意: 向きを人にしないと、置き場所によっては無地の裏板だけが映る
- 近い物: 窓の両脇に棚があり肖像画を飾る学会の部屋は `props/bookwall`

書斎で、机の後ろの人が本棚を見て話す台本。このまま動く。

```json
{ "format": 2, "title": "書斎の本棚", "seed": 1, "stages": {"study": {"name": "書斎", "like": "room", "values": {"style": "western", "wide": 6.8, "deep": 6, "high": 3.2, "table": "wood", "windowStuff": "walnut", "trimStuff": "walnut"}}},
  "cast": [{"id": "dmitri", "name": "ドミトリー", "person": {"seed": 18340, "sex": 1, "age": 40, "hair": {"hat": "none"}, "wear": {"top": "shirtVest", "over": "longCoat", "overColour": "#3f4a5c", "bottom": "straight", "shoes": "leather", "slung": "none", "waist": "none"}, "look": {"beard": "longFull"}}}], "props": [{"id": "books", "name": "本棚", "prop": "bookcase"}],
  "scenes": [{"id": "s1", "title": "書斎の本棚", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"books": "by-the-window", "dmitri": "behind-table"}, "faces": {"books": "dmitri"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "sit", "who": "dmitri", "on": "table-seat", "already": true}, {"id": "e2", "do": "shot", "on": "books", "size": "whole"}, {"id": "e3", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "dmitri", "size": "whole", "with": "books"}, {"id": "e5", "do": "look", "who": "dmitri", "at": "books"}, {"id": "e6", "do": "say", "who": "dmitri", "text": "あの本は、どこに置いたかな。"}]},
      {"id": "b3", "events": [{"id": "e7", "do": "shot", "on": "books", "size": "knees"}, {"id": "e8", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 2-b07d38 -->
