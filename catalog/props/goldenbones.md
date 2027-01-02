# 岩の中の金色の骨（炭鉱で見つかった恐竜の骨）

黒い岩に太い骨2本とあばら、背骨が半ば埋まり、金色の鉱物のかけらと小さなきらめき（動かない）が散る。幅約90 cm。1878年にベルギーの炭鉱で、金のように光る鉱物の付いた骨が見つかった話のための物。

- 使える所: JSON の台本
- 別名: 発掘された骨、化石の骨、恐竜の骨、金の骨、光る骨、黄鉄鉱、岩の中の骨、炭鉱の化石、出土した骨、地層の化石、発掘現場、fossil bones、golden bones、pyrite
- 向く: 炭鉱の人が、足もとの岩から出た骨を見下ろして指さす場面。骨を上から大きく映して発見を伝える画
- 向かない: 骨を手に取って調べる場面（持てない）
- 置き方: `stages/room`（`style` を `warehouse`、机と窓を無し）の `floor-middle`、人は `floor-middle-beside`
- 撮り方: 高い所からの膝までの寄りか接写で、骨と金色のかけらが大きく映る。引くと低くて小さい
- 近い物: `props/iguanodon` は、組み上げた全身の骨格

炭鉱の人が床の骨を見つけて指さす台本。このまま動く。

```json
{ "format": 2, "title": "炭鉱で光る骨", "seed": 1,
  "stages": {"mine": {"name": "倉庫", "like": "room", "values": {"style": "warehouse", "table": "none", "windows": 0, "gates": 0, "wide": 8, "deep": 7, "high": 3}}},
  "cast": [{"id": "miner", "name": "炭鉱の人", "person": {"seed": 1, "sex": 1, "age": 40, "costume": "gaslight.worker"}}],
  "props": [{"id": "it", "name": "光る骨", "prop": "goldenbones"}],
  "scenes": [{"id": "s1", "title": "場面", "stage": "mine", "time": "day", "seen": "as-film", "begins": {"at": {"miner": "floor-middle-beside", "it": "floor-middle"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "knees", "height": "high"},
      {"id": "e2", "do": "wait", "long": "long"}] },
    { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "miner", "size": "whole", "with": "it"},
      {"id": "e4", "do": "look", "who": "miner", "at": "it"},
      {"id": "e5", "do": "gesture", "who": "miner", "how": "point", "to": "it"},
      {"id": "e6", "do": "say", "who": "miner", "text": "見ろ。岩の中で、何かが光ってる。"}] },
    { "id": "b3", "events": [{"id": "e7", "do": "shot", "on": "it", "size": "close", "height": "high"},
      {"id": "e8", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 2-b271a9 -->
