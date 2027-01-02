# 空気の管のふた（ロケットのタンクの通気口）

灰色の金属の板に、曲がった灰色の管と、ナットで締めた赤銅色の丸いふたが立ち、横に細い赤銅の管が弧を描く。高さは立つ人の膝ほど。ロケットの燃料タンクの内側にある部品を単純にした作り物。

- 使える所: JSON の台本
- 別名: 通気口のふた、空気の管、配管、パイプ、タンクのふた、バルブ、ナットのふた、ロケットの部品、燃料タンク、工場の部品、rocket tank cap、repair、pipe cap、vent
- 向く: 技術者がひざをつき、スパナで締めて管のふたを修理する場面
- 向かない: 水を出す蛇口の場面は `props/tap`。手に持って運ぶ場面（持てない）
- 置き方: `stages/room`（`style` は `warehouse`、幅10、奥行き7、机を無し）の `floor-middle`。直す人も同じ立ち位置に置き、スパナを持たせる
- 撮り方: 直す人を狙う全身寄りで手元とふたが入る。ふたを狙う全身寄りでは、人の頭が画面の上で切れる
- 近い物: 直すのに使う工具は `props/wrench`

技術者が、空気の管のふたのナットをスパナで回して直す台本。このまま動く。

```json
{"format": 2, "title": "ふたを直す", "seed": 1, "stages": {"shop": {"name": "作業場", "like": "room", "values": {"style": "warehouse", "wide": 10, "deep": 7, "high": 4, "table": "none"}}}, "cast": [{"id": "dunn", "name": "技術者", "person": {"seed": 6, "sex": 0, "age": 27, "costume": "today.worker"}}], "props": [{"id": "cap", "name": "空気の管のふた", "prop": "tankcap"}, {"id": "wrench", "name": "スパナ", "prop": "wrench"}], "scenes": [{"id": "s1", "title": "ふたを直す", "stage": "shop", "time": "day", "seen": "as-film", "begins": {"at": {"dunn": "floor-middle", "cap": "floor-middle", "wrench": "dunn"}, "faces": {"dunn": "cap"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "dunn", "size": "whole"}, {"id": "e2", "do": "use", "who": "dunn", "what": "wrench", "how": "mend", "on": "cap"}]}, {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "cap", "size": "whole"}, {"id": "e4", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-a2d8c0 -->
