# 布の上の鉄くぎ、銅線、金の指輪と、空気の入ったびん（元素の見本）

紺色の布に、左から鉄のくぎ3本、赤茶の銅線の巻き、金色の輪、コルク栓をした空の丸いびんが並ぶ。
幅約48 cmの机の上の小物で、淡い平塗りの簡素な絵柄。何も動かない。

- 使える所: JSON の台本
- 別名: 元素、元素の見本、物のもと、材料、金属、鉄くぎ、釘、銅線、金の指輪、ガラスびん、フラスコ、空気、酸素、化学、理科、elements、iron、copper、gold、flask
- 向く: 学者が机の上の物を指して、鉄や銅や金などの元素を説明する場面。身の回りの材料の違いを見せる接写
- 向かない: 指輪をはめる、びんを持ち上げる場面（持てない）。指にはめる指輪は `props/ring`
- 置き方: `stages/room`（幅6.8 m、奥行き6 m）の `table-middle`。人は `behind-table` に座る
- 撮り方: 接写で4つがはっきり見分けられる。胸までの寄りでは小さく、全身の寄りではびんのほかは見分けにくい
- 近い物: 六つの小さな金属のかけらを寄せる物は `props/sixgrains`

机の上の四つの物を映して、人が名前を言う台本。このまま動く。

```json
{ "format": 2, "title": "物のもと", "seed": 1, "stages": {"study": {"name": "書斎", "like": "room", "values": {"style": "western", "wide": 6.8, "deep": 6, "high": 3.2, "table": "wood"}}},
  "cast": [{"id": "dmitri", "name": "ドミトリー", "person": {"seed": 18340, "sex": 1, "age": 40, "hair": {"hat": "none"}, "wear": {"top": "shirtVest", "over": "longCoat", "overColour": "#3f4a5c", "bottom": "straight", "shoes": "leather", "slung": "none", "waist": "none"}, "look": {"beard": "longFull"}}}], "props": [{"id": "stuffs", "name": "四つの物", "prop": "fourstuffs"}],
  "scenes": [{"id": "s1", "title": "物のもと", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"stuffs": "table-middle", "dmitri": "behind-table"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "stuffs", "size": "close"}, {"id": "e2", "do": "sit", "who": "dmitri", "on": "table-seat", "already": true}, {"id": "e3", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "dmitri", "size": "chest", "with": "stuffs"}, {"id": "e5", "do": "look", "who": "dmitri", "at": "stuffs"}, {"id": "e6", "do": "say", "who": "dmitri", "text": "鉄、銅、金。びんの中には、空気。"}]},
      {"id": "b3", "events": [{"id": "e7", "do": "shot", "on": "stuffs", "size": "close"}, {"id": "e8", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-0bb307 -->
