# 湾の模型（三本の線で船の位置を示す盤）

脚の付いた斜めの盤の模型。青い海と緑の岸があり、岸には塔、丸い丘、縞の灯台、海には灰色の船が載る。岸の三か所から棒が伸び、初めの値では船の所で出会って、輪が船を囲む。幅は1.56 mで、高さは大人の胸より低い。

- 使える所: JSON の台本
- 別名: 湾の模型、港の模型、海の模型、地図の模型、地図、海図、ジオラマ、灯台と船、船の位置、方位の線、三点測量、三角測量、交会法、作戦盤、bay model、harbour model、map table、bearings、triangulation
- 向く: 人が盤の横で、三本の線が重なる所に船がいると説明する場面
- 向かない: 船が海を進むなど、盤の上が動く場面（動かない）
- 置き方: `stages/room`（机を無し）の `floor-middle` に置き、人は `floor-middle-beside`
- 撮り方: 全身の寄りで、盤と人が一緒に入る
- 近い物: 三本の線で船の位置を出す板の海図は `props/fixchart`

| 値 `lines` | 見た目 |
| --- | --- |
| `meets` | 三本が船の所で出会い、輪が船を囲む |
| `apart` | 赤い三本が交わらず、船の所でそろわない。輪は無い |

航海士が模型を指して船の位置を説明する台本。このまま動く。

```json
{ "format": 2, "title": "船の場所を当てる", "seed": 1,
  "stages": {"r": {"name": "作戦室", "like": "room", "values": {"wide": 8, "deep": 6, "high": 3, "table": "none"}}},
  "cast": [{"id": "ann", "name": "航海士", "person": {"seed": 1, "sex": 0, "age": 35, "costume": "today.office"}}],
  "props": [{"id": "model", "name": "湾の模型", "prop": "bay"}],
  "scenes": [{ "id": "s1", "title": "船の場所を当てる", "stage": "r", "time": "day", "seen": "as-film", "begins": {"at": {"model": "floor-middle", "ann": "floor-middle-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "model", "size": "whole"}, {"id": "e2", "do": "look", "who": "ann", "at": "model"}, {"id": "e3", "do": "say", "who": "ann", "text": "岸の三か所から、船の方角を測ります。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "ann", "with": "model", "size": "whole"}, {"id": "e5", "do": "say", "who": "ann", "text": "三本の線が重なる所に、船がいます。"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "model", "size": "whole"}, {"id": "e7", "do": "wait", "long": "long"}]}] }] }
```

- 線がばらばらの図にする: `model` の `values` を `{ "lines": "apart" }` にする

<!-- 確かめた版 1-f7fc60 -->
