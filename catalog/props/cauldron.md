# 蜜酒の大釜（両脇に輪の取っ手が付いた金属の釜）

丸い腹に厚い縁が付いた、幅約81 cmの据え置きの釜。初めは暗い鉄色で中は空。満杯にすると茶色の液面が見える。

- 使える所: JSON の台本
- 別名: 大釜、大鍋、釜、鉄鍋、銅鍋、蜜酒、蜂蜜酒、宴会、北欧神話、詩の蜜酒、cauldron、mead
- 向く: 宴の大釜を上からのぞく場面、酒の入った釜を見せる場面
- 向かない: 人が持って運ぶ場面、釜を傾けて注ぐ場面。注ぐなら `props/kettle`
- 置き方: `stages/stone-town` の `centre` に置く。中身を見せるときは、場面の初めの状態を `full` にする
- 撮り方: 釜を狙い、高い位置からひざまでの寄りで撮ると、両側の輪と中身が見える
- 近い物: 木の板をたがで締めた器は `props/tub`

`wide` は取っ手を除く胴の直径。`metal` は鉄、銅、真鍮から選べる。中身には茶の色を使っている。

蜜酒を満たした大釜を見せる台本。このまま動く。

```json
{ "format": 2, "title": "蜜酒を満たした大釜を見せる", "seed": 1,
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } }],
  "props": [{ "id": "it", "name": "大釜", "prop": "cauldron" }],
  "scenes": [{ "id": "s1", "title": "蜜酒を満たした大釜を見せる", "stage": "stone-town", "time": "day", "seen": "as-film", "begins": { "are": { "it": "full" }, "at": { "ann": "centre-beside", "it": "centre" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "it", "size": "knees", "height": "high" }, { "id": "e2", "do": "wait", "long": "long" }] }] }] }
```

<!-- 確かめた版 1-b0b9c3 -->
