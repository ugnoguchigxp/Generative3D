# 病院の鉄のベッド（寝かせる病室の寝台）

黒い鉄の柵と真鍮の丸い飾り、白い敷布団、重ねた枕、青い毛布のベッド。長さ2.2 m。
19世紀の病院の話のための物で、値で今の手術室の白いベッドにもなる。簡素な絵柄。

- 使える所: JSON の台本
- 別名: 寝台、病院のベッド、病室、手術台、患者の寝床、入院、診察台、けが人を寝かせる、麻酔、患者が寝る台、hospital bed、sickbed
- 向く: 麻酔で眠る患者のそばで医者が話す場面。患者が枕にもたれて足の方を向く場面
- 向かない: 家の寝室で布団に入る場面。代わりは `props/bed`
- 置き方: `stages/room`（値 table を none、6×9 m）の `floor-middle-beside`。寝る人も同じ所、医者は `behind-table`
- 撮り方: 患者を狙った `front` の高い位置の膝までの寄り。全身の高い寄りは、部屋の灯りが手前をふさいだ
- 近い物: こぶのある足だけを近くで見せる物は `props/struckthigh`

| 値 `thigh` | 見せ方 |
| --- | --- |
| `plain` | 鉄のベッド。膝から先に毛布 |
| `lump` `cut` `bound` | 右のももに大きなこぶ、こぶの上の赤い線、包帯のどれか |
| `today` | 今の手術室の白いベッド。胸の下まで青緑の布 |

医者が、ベッドで眠る患者のそばで話す台本。このまま動く。

```json
{ "format": 2, "title": "病室のベッド", "seed": 1,
  "stages": {"ward":{"name":"病室","like":"room","values":{"style":"western","wide":6,"deep":9,"high":3.6,"table":"none","switch":"none"}}},
  "cast": [{"id":"patient","name":"患者","person":{"seed":18678,"sex":1,"age":57,"costume":"gaslight.gentleman","hair":{"hat":"none"},"wear":{"top":"bandShirt","over":"none","necklace":"none"}}},{"id":"doctor","name":"医者","person":{"seed":18559,"sex":1,"age":67,"costume":"gaslight.gentleman"}}],
  "props": [{"id":"cot","name":"病室のベッド","prop":"sickbed"}],
  "scenes": [{ "id": "s1", "title": "病室のベッド", "stage": "ward", "time": "day", "seen": "as-film",
    "begins": {"at":{"cot":"floor-middle-beside","patient":"floor-middle-beside","doctor":"behind-table"},"faces":{"doctor":"patient"}},
    "beats": [
      { "id": "b1", "events": [
        {"id":"e1","do":"shot","on":"patient","size":"knees","from":"front","height":"high"},
        {"id":"e2","do":"sit","who":"patient","on":"cot","already":true},
        {"id":"e3","do":"feel","who":"patient","mood":"under"},
        {"id":"e4","do":"look","who":"doctor","at":"patient"},
        {"id":"e5","do":"say","who":"doctor","text":"よく、眠っていますね。"} ] },
      { "id": "b2", "events": [
        {"id":"e6","do":"shot","on":"patient","size":"knees","from":"front","height":"high"},
        {"id":"e7","do":"narrate","text":"しばらく、このまま寝かせておきます。"},
        {"id":"e8","do":"wait","long":"long"} ] } ] }] }
```

- 今の手術室のベッドにする: `cot` に `"values": { "thigh": "today" }` を足す

<!-- 確かめた版 3-2b5916 -->
