# 柱廊に囲まれた古代ギリシャのけいこ場（四方を列柱が囲む中庭）

白い円柱と赤茶の瓦屋根の回廊が、平らな土の中庭を四方から囲み、外の遠くに岩山の上の神殿が見える。
古代アテナイのけいこ場を思わせる造りで、屋根の下や四方に人々が立つ。建物は大きく、奥の岩山まで含めると奥行きは130 mほど。

- 使える所: JSON の台本
- 別名: 柱廊、列柱、回廊、中庭、けいこ場、稽古場、体育場、運動場、訓練場、学び舎、古代ギリシャ、アテネ、アテナイ、神殿の見える広場、ソクラテス、哲学の問答、palaestra、stoa、colonnade、gymnasium
- 向く: 古代ギリシャの人が柱廊の中庭で向かい合って語り合う場面、大勢の見物人に囲まれた中で問答する場面
- 向かない: 石の町の通りや家並みを歩く場面。家や泉のある町は `stages/stone-town`
- 置き方: `stages/stone-town` の町と中央の物と並木を無しにして、これは `bench-beside`。人は `centre` と `centre-beside`
- 撮り方: 話す人の全身や胸の寄りで柱廊が背景に並ぶ。これ自体に寄る絵は、外の高い所から屋根を見下ろす画になる
- 注意: 舞台の家を残すと、建物がこれと混み合って見える
- 近い物: 壁画のある神殿の壁だけは `props/templewall`

| 値 `with` | 人の様子 |
| --- | --- |
| `crowd` | 四方に大勢の見物人が並ぶ |
| `few` | 屋根の下で少しの人が立ち話をする（初めの値） |
| `nobody` | 中にだれもいない |

柱廊の中庭で、年長の人と若者が話す台本。このまま動く。

```json
{ "format": 2, "title": "けいこ場の立ち話", "seed": 1,
  "stages": {"yard": {"name": "けいこ場", "like": "stone-town", "values": {"town": "none", "centre": "none", "trees": "none", "floor": "earth", "lamps": "none", "bench": "stone", "beyond": "hills", "benches": 0, "bins": 0, "planters": 0, "tables": 0}}},
  "cast": [
    {"id": "elder", "name": "年長の人", "person": {"seed": 31, "sex": 1, "age": 52, "costume": "ancient.citizen"}},
    {"id": "youth", "name": "若者", "person": {"seed": 12, "sex": 1, "age": 20, "costume": "ancient.citizen"}}],
  "props": [{"id": "hall", "name": "けいこ場", "prop": "stoa"}],
  "scenes": [{ "id": "s1", "title": "けいこ場", "stage": "yard", "time": "day", "seen": "as-film",
    "begins": {"at": {"hall": "bench-beside", "elder": "centre", "youth": "centre-beside"}, "faces": {"elder": "youth", "youth": "elder"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "elder", "size": "whole", "with": "youth"},
        {"id": "e2", "do": "narrate", "text": "柱の並ぶ、けいこ場です。"},
        {"id": "e3", "do": "wait", "long": "long"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "on": "elder", "size": "knees", "with": "youth"},
        {"id": "e5", "do": "say", "who": "elder", "text": "今日のけいこは、ここまでにしよう。"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "youth", "size": "chest"},
        {"id": "e7", "do": "say", "who": "youth", "text": "もう少し、話を聞かせてください。"} ] } ] }] }
```

- 見物人を増やす: `hall` の `values` を `{ "with": "crowd" }` にする

<!-- 確かめた版 1-6433ba -->
