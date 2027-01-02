# 手に持つ棒磁石（赤と青のN極S極の磁石）

半分が赤、半分が青の、角ばった細い棒の磁石。長さは22 cmで、片手で持てる。赤い側がN極。
ファラデーが電磁誘導を調べる話（1831年ごろ）のために作った、簡素な絵柄。

- 使える所: JSON の台本
- 別名: 磁石、じしゃく、棒磁石、永久磁石、N極とS極、赤と青の磁石、マグネット、理科の実験道具、電磁誘導、発電の実験、ファラデー、差し込む磁石、bar magnet、magnet
- 向く: 学者が針金の筒に磁石をさしこみ、針の振れを確かめる場面。机に置いた磁石を見せる場面
- 向かない: 磁石のまわりの線（磁力線）を見せる場面。代わりは `props/unseenlines`
- 置き方: `stages/room` の机（12×10 m、値 table を four）。人は `behind-table`、筒は `table-middle`。さしこむ相手は `props/woundtube`
- 撮り方: さしこむ所は筒を狙った接写が読める。持つ人の胸までの寄りでは、磁石が画面の下の字幕に隠れた
- 時間: 身ぶりは7.2秒。約2.1秒で筒に入り、約4.2秒で抜く
- 近い物: 磁石がひとりでに出入りする大きな図は `props/coilneedle`

学者が棒磁石を針金の筒にさしこんで、針の振れを見る台本。このまま動く。

```json
{ "format": 2, "title": "磁石と筒", "seed": 1,
  "stages": {"lab":{"name":"実験の部屋","like":"room","values":{"style":"western","wide":12,"deep":10,"high":4,"table":"four","switch":"none","lamp":"candles"}}},
  "cast": [{"id":"sage","name":"学者","person":{"seed":1795,"sex":1,"age":39,"costume":"gaslight.gentleman"}}],
  "props": [{"id":"magnet","name":"棒の磁石","prop":"barmagnet"},{"id":"tube","name":"針金の筒","prop":"woundtube"}],
  "scenes": [{ "id": "s1", "title": "磁石と筒", "stage": "lab", "time": "day", "seen": "as-film",
    "begins": {"at":{"sage":"behind-table","tube":"table-middle","magnet":"sage"},"faces":{"sage":"tube","tube":"behind-table-beside"}},
    "beats": [
      { "id": "b1", "events": [
        {"id":"e1","do":"shot","on":"sage","size":"chest"},
        {"id":"e2","do":"look","who":"sage","at":"tube"},
        {"id":"e3","do":"say","who":"sage","text":"この磁石を、筒に入れてみよう。"} ] },
      { "id": "b2", "events": [
        {"id":"e4","do":"shot","on":"tube","size":"close"},
        {"id":"e5","do":"use","who":"sage","what":"magnet","how":"plunge","on":"tube"},
        {"id":"e6","do":"comeOpen","what":"tube"},
        {"id":"e7","do":"narrate","text":"さっと、さしこむ。"} ] } ] }] }
```

<!-- 確かめた版 1-4f3a60 -->
