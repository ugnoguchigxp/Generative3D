# 丸い平焼きパン（手に持ってかじる）

縁の形が不ぞろいな、薄くて丸い茶色のパン。表に焼き色の明るい筋がある。差し渡しは約17 cm。
片手で持ち、かじるたびに欠けが広がって小さくなり、8口で手に持つ所が残る。面の平らな簡素な絵柄で、かまどで焼く昔の土地の食べ物に合う。

- 使える所: JSON の台本
- 別名: 平焼きパン、丸パン、薄焼きパン、ピタ、ナン、食べ物、食料、食事、パン屋、村、昼食、食べる、bread、flatbread、eat
- 向く: 羊飼いが村の広場に立ってパンをかじり、味をほめる場面
- 向かない: ちぎって分ける場面（形は分かれない）。三つを皿に並べた画は `props/ovenloaves`
- 置き方: `stages/mud-village` の `centre` で、人に初めから持たせる
- 撮り方: 人を狙う胸までの寄り。口元のパンと、下ろした手の欠けたパンが大きく映る
- 時間: 1口は約4.8秒で、終わると手を下ろして持ったまま残る
- 近い物: `props/bread` は四角い食パン1枚

羊飼いがパンをかじる台本。このまま動く。

```json
{ "format": 2, "title": "パンを食べる", "seed": 1,
  "cast": [{"id":"dan","name":"ダン","person":{"seed":9,"sex":1,"age":28,"costume":"ancient.shepherd"}}],
  "props": [{"id":"bun","name":"平焼きパン","prop":"flatbread"}],
  "scenes": [{ "id": "s1", "title": "パンを食べる", "stage": "mud-village", "time": "day", "seen": "as-film",
    "begins": {"at":{"dan":"centre","bun":"dan"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"dan","size":"chest"},{"id":"e1-1","do":"use","who":"dan","what":"bun","how":"eat"}] },
      { "id": "b2", "events": [{"id":"e2-0","do":"shot","on":"dan","size":"chest"},{"id":"e2-1","do":"say","who":"dan","text":"焼きたては、うまいな。"}] }] }] }
```

<!-- 確かめた版 2-a21651 -->
