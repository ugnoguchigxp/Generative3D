# 昔の家や蔵の物（薪の山、槍と盾の棚、収穫のかご、土のつぼ、手おけ）

屋根の下に積んだ薪、槍と盾を立てた棚、野菜の入った大きなかご、地面に並ぶ土のつぼと鉢、ふたの付いた木の手おけから、一つを選ぶ。
共用の部品を並べた、簡素な絵柄。

- 使える所: JSON の台本
- 別名: 薪、まき、たきぎ、薪棚、槍立て、武器棚、武器庫、武具、収穫、野菜かご、籠、作物、壺、土のつぼ、かめ、土器、桶、手おけ、水おけ、蔵、納屋、番小屋、firewood、spears、armoury、harvest、pots、buckets
- 向く: 昔の家、城、蔵、農家、市場、船着き場
- 向かない: 手に取って運ぶ水がめは `props/waterjar`、手に持つ槍は `props/spear`
- 置き方: 壁ぎわか、家の前の地面に置く
- 撮り方: 引きの絵で形が分かる
- 近い物: つぼの並ぶ棚は `props/shelves` の `crocks`、米俵は `props/ricebale`

| 値 `kind` | 姿 |
| --- | --- |
| `woodpile`（初め） | 屋根の付いた薪の山 |
| `spears` | 槍と盾を立てた棚 |
| `harvest` | 収穫した物の入ったかご |
| `crocks` | 土のつぼと鉢 |
| `pails` | ふたの付いた木の手おけ |

城の番小屋の台本。このまま動く。

```json
{ "format": 2, "title": "城の番小屋", "seed": 1,
  "stages": {"place": {"name": "城の番小屋", "like": "room", "values": {"style": "medieval"}, "set": {"laid": 2, "things": [
        {"id": "spears", "prop": "oldstore", "values": {"kind": "spears"}, "at": {"in": "back"}},
        {"id": "wood", "prop": "oldstore", "at": {"in": "back-left"}},
        {"id": "table", "prop": "table", "at": {"in": "middle"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "城の番小屋", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "今夜の見張りはだれだ。"}]}]}] }
```

<!-- 確かめた版 1-2f0249 -->
