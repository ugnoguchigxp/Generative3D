# べっこうのくし（机に置く、カメのこうらのくし）

背が半円の茶色いくしで、下に細かい歯が縦に並び、片面の背に赤茶色のまだらがある。歯を下にして立つ。
幅17 cmの小物。江戸の終わりごろの、田中久重の生まれた家（かざり物の店）の話に使っている、面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 櫛、クシ、べっこう、鼈甲、べっ甲のくし、べっこう細工、亀の甲羅のくし、かざり物、装飾品、小間物、工芸品、comb、tortoiseshell comb
- 向く: かざり物の店の主人が、机のくしを前に、何で作ったかを話す場面。職人の仕事の品を大きく見せる画
- 向かない: 手に取る、髪にさす場面（持てない）。髪にさすくしは `props/comb`
- 置き方: `stages/room`（`style` は `japanese`、机は `four`、幅8 m、奥行き6.2 m）の `table-middle`。人は `behind-table`
- 撮り方: くしを狙う見下ろしの接写。全身の寄りや人を入れた画では小さな点になる

くしを作る店の主人が、机のくしを見せる台本。このまま動く。

```json
{ "format": 2, "title": "こうらのくし", "seed": 1,
  "stages": {"shop": {"name": "かざり物の店", "like": "room", "values": {"style": "japanese", "table": "four", "switch": "none", "wide": 8, "deep": 6.2, "high": 2.7, "lamps": 0, "wallStuff": "sage-wall"}}},
  "cast": [{"id": "ann", "name": "主人", "person": {"seed": 8411, "sex": 1, "age": 52, "blend": "eastAsian", "costume": "oldJapan.townsman"}}],
  "props": [{"id": "it", "name": "くし", "prop": "shellcomb"}],
  "scenes": [{ "id": "s1", "title": "こうらのくし", "stage": "shop", "time": "day", "seen": "as-film",
    "begins": { "at": {"ann": "behind-table", "it": "table-middle"} },
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "it", "size": "close", "height": "high"},
        {"id": "e2", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "ann", "size": "chest", "with": "it"},
        {"id": "e4", "do": "look", "who": "ann", "at": "it"},
        {"id": "e5", "do": "say", "who": "ann", "text": "カメのこうらで作った、くしです。"}] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "it", "size": "close", "height": "high"},
        {"id": "e7", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-784103 -->
