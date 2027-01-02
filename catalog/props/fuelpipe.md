# ナットでつないだ燃料の管（割れたナットの継ぎ目）

灰色の細い管を中央の六角ナットでつなぎ、木の小さな台二つに載せた物。初めの値では、ナットにぎざぎざの黒いひびと茶色い点がある。幅約36 cm。2006年の小型ロケットの打ち上げ失敗の原因とされた、腐食して割れたナットを描いた模型。

- 使える所: JSON の台本
- 別名: 燃料パイプ、配管、パイプ、管の継ぎ目、ナット、六角ナット、割れたナット、さびたナット、継手、ロケットの部品、エンジンの部品、故障の原因、事故調査、fuel pipe、fuel line、nut、fitting
- 向く: 技術者が机の上の管を指さし、手に取ってナットのひびを調べる場面。値を替えて、割れたナットと新しいナットを比べる画
- 向かない: 管から燃料や水が漏れる場面（動きは無い）
- 置き方: `stages/room`（`style` を `warehouse`、幅10・奥行き7・高さ4 m）の `table-middle`、人は `behind-table`
- 撮り方: 机の上では、後ろ側（back）からの胸までの寄りで形が分かる。ひびは、手に持った管への接写が一番よく見える
- 近い物: `props/tankcap` は、床に置く大きな管のふた

| `nut` | ナット |
| --- | --- |
| `cracked`（初め） | 黒いぎざぎざのひびと茶色い点がある |
| `sound` | ひびの無い、きれいな六角ナット |

技術者が机の管を見せてから手に取る台本。このまま動く。

```json
{ "format": 2, "title": "管のナットを調べる", "seed": 1,
  "stages": {"shop": {"name": "作業場", "like": "room", "values": {"style": "warehouse", "wide": 10, "deep": 7, "high": 4, "windows": 0, "gates": 0}}},
  "cast": [{"id": "man", "name": "技術者", "person": {"seed": 1, "sex": 1, "age": 40, "costume": "work.mechanic"}}],
  "props": [{"id": "it", "name": "燃料の管", "prop": "fuelpipe", "values": {"nut": "cracked"}}],
  "scenes": [{"id": "s1", "title": "場面", "stage": "shop", "time": "day", "seen": "as-film", "begins": {"at": {"man": "behind-table", "it": "table-middle"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "chest", "from": "back"},
      {"id": "e2", "do": "wait", "long": "long"}] },
    { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "chest", "from": "back"},
      {"id": "e4", "do": "gesture", "who": "man", "how": "point", "to": "it"},
      {"id": "e5", "do": "say", "who": "man", "text": "このナットを、見てください。"}] },
    { "id": "b3", "events": [{"id": "e6", "do": "shot", "on": "man", "size": "knees"},
      {"id": "e7", "do": "pickUp", "who": "man", "what": "it"}] },
    { "id": "b4", "events": [{"id": "e8", "do": "shot", "on": "it", "size": "close"},
      {"id": "e9", "do": "wait", "long": "long"}] } ] }] }
```

- 新しいナットにする: `it` の `values` を `{ "nut": "sound" }` にする

<!-- 確かめた版 1-341906 -->
