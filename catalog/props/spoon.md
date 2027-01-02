# ティースプーン（カップの中を混ぜる小さなさじ）

柄がゆるく反った、銀灰色の小さなさじ。長さ約14 cmと細く、引きではほとんど見えない。

- 使える所: JSON の台本
- 別名: スプーン、さじ、匙、ティースプーン、小さじ、食器、カトラリー、台所、喫茶店、食堂、spoon、teaspoon
- 向く: 台所の食卓で、人が飲み物の入ったカップをかき混ぜて、さじを置く場面
- 向く: 人が懐やポケットからさじを出して見せ、またしまう場面
- 向かない: さじですくって口へ運び、食べる場面（食べる動きは無い）
- 置き方: `stages/kitchen` で人は `dining`、カップは `table-middle`。さじは初めから持たせ、`table-corner` に置く
- 撮り方: 混ぜる組は、カップも入れて人のひざまでの寄りにする。さじは、置いたあとの接写で大きく映る
- 時間: 混ぜるのは約6秒。空のカップは混ぜられず、台本が止まる
- 近い物: 混ぜる相手は `props/mug`

人がカップを混ぜ、さじを置く台本。このまま動く。

```json
{ "format": 2, "title": "カップを混ぜる", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "cup", "name": "カップ", "prop": "mug", "values": {"drink": "coffee"}}, {"id": "spoon", "name": "スプーン", "prop": "spoon"}],
  "scenes": [{ "id": "s1", "title": "カップを混ぜる", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "dining", "cup": "table-middle", "spoon": "ann"}, "are": {"cup": "full"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees", "with": "cup"}, {"id": "e2", "do": "use", "who": "ann", "what": "spoon", "how": "stir", "on": "cup"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e4", "do": "say", "who": "ann", "text": "よく混ざった。"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "whole", "with": "spoon"}, {"id": "e6", "do": "putDown", "who": "ann", "what": "spoon", "at": "table-corner"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "spoon", "size": "close"}, {"id": "e8", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 2-0cf82e -->
