# 台に載った飾り箱（金・銀・鉛の三つの箱）

石の一本脚の台に赤い布を掛け、丸くふくらんだ蓋の小箱を載せた物。布には文字の並んだ札が付くが、字は読めない。初めの値は金で、胴に渦の飾りと赤い石があり、内側は赤い。台ごとの高さは0.83 m。

- 使える所: JSON の台本
- 別名: 飾り箱、宝箱、小箱、手箱、宝石箱、金の箱、鉛の箱、三つの箱、箱選び、蓋を開ける箱、開く箱、中に絵姿、台座の箱、ヴェニスの商人、casket、caskets、treasure box、jewel box
- 向く: 人が台の上の箱の蓋を開けて中を改める場面、金・銀・鉛の箱から一つを選ぶ話
- 向かない: 箱を手に持って運ぶ場面（持てない）
- 置き方: `stages/room`（机を無し）の `floor-middle` に、開ける人と同じ立ち位置で置く
- 撮り方: 人と一緒の全身の寄りでは箱が横向きになる。中は、後ろから見下ろす胸までの寄りで箱を狙う
- 注意: 中に入れた絵姿は立ったままで、真上からは上の縁しか見えない
- 近い物: 床に置く平蓋や宝箱の形の箱は `props/chest`

| 値 `stuff` | 見た目 |
| --- | --- |
| `gold` | 金色。渦の飾りと赤い石 |
| `silver` | 銀色。胴に縦の柱の飾り |
| `lead` | 青みがかった暗い灰色。飾りが少ない |

人が鉛の箱を開け、中の絵姿を真上からのぞく台本。このまま動く。

```json
{ "format": 2, "title": "鉛の箱を開ける", "seed": 1,
  "stages": {"r": {"name": "広間", "like": "room", "values": {"style": "medieval", "wide": 8, "deep": 6, "high": 3.2, "table": "none"}}},
  "cast": [{"id": "ben", "name": "バッサーニオ", "person": {"seed": 2, "sex": 1, "age": 28, "costume": "medieval.merchant"}}],
  "props": [{"id": "box", "name": "鉛の箱", "prop": "casket", "values": {"stuff": "lead"}}, {"id": "pic", "name": "絵姿", "prop": "portrait"}],
  "scenes": [{ "id": "s1", "title": "鉛の箱を開ける", "stage": "r", "time": "day", "seen": "as-film", "begins": {"at": {"ben": "floor-middle", "box": "floor-middle", "pic": "box"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ben", "with": "box", "size": "whole"}, {"id": "e2", "do": "say", "who": "ben", "text": "この箱を開けてみよう。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ben", "with": "box", "size": "whole"}, {"id": "e4", "do": "open", "who": "ben", "what": "box"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "box", "size": "chest", "height": "above", "from": "back"}, {"id": "e6", "do": "wait", "long": "long"}]}] }] }
```

- 銀の箱にする: `box` の `values` を `{ "stuff": "silver" }` にする

<!-- 確かめた版 1-2f78e4 -->
