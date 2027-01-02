# 壁に掛かる物（時計、額の絵、戸棚、かけ鉤、工具の板、二本の刀、エアコン）

部屋の壁の、顔の高さかその上に掛かる。初めは額に入った絵が一枚。床は取らない。
共用の部品を使った、簡素な絵柄。

- 使える所: JSON の台本
- 別名: 掛け時計、壁時計、柱時計、時計、額縁、額、絵画、写真立て、吊り戸棚、壁の棚、フック、掛け鉤、上着掛け、工具掛け、木刀、木刀掛け、刀掛け、竹刀、道場、エアコン、空調、wall clock、picture frame、hooks、air conditioner
- 向く: 学校、事務所、工房、道場、家の居間。壁に掛かる物で、場所と時代が分かる所
- 向かない: 字の書いた紙や布は `props/hanging`。壁の黒板は `props/board` の `stands` を `none` にする
- 置き方: 奥の壁に掛かるのが初め。左や右と言えば横の壁、棚の奥と言えば棚の上の壁。窓と戸はよける
- 撮り方: 引きの絵で見えるのは奥の壁
- 近い物: 床に立つ棚は `props/shelves`

| 値 `kind` | 姿 |
| --- | --- |
| `picture`（初め）・`pictures` | 額の絵が一枚、三枚 |
| `clock` | 丸い時計 |
| `cupboard`・`hooks` | 吊り戸棚、袋と手ぬぐいの掛かった鉤 |
| `tools` | 工具の掛かった板 |
| `swords` | 二本の刀 |
| `air-conditioner` | エアコン |

道場の台本。このまま動く。

```json
{ "format": 2, "title": "剣の道場", "seed": 1,
  "stages": {"place": {"name": "剣の道場", "like": "room", "values": {"style": "japanese"}, "set": {"laid": 2, "things": [
        {"id": "swords", "prop": "wallthing", "values": {"kind": "swords"}, "at": {"in": "back"}},
        {"id": "words", "prop": "hanging", "values": {"kind": "scroll", "words": "不動心"}, "at": {"in": "back-right"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "剣の道場", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "けいこを始めましょう。"}]}]}] }
```

<!-- 確かめた版 1-33f6fd -->
