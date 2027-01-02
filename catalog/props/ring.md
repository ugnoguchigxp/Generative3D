# 指にはめる、石の付いた指輪

金色の細い輪に、小さな石を一つ爪で留めた指輪。内径は約1.8 cmの実物大で、画面ではとても小さい。
石を無くした輪や、平たい台を持つ印章の指輪にもなる。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 指輪、ゆびわ、リング、婚約指輪、結婚指輪、印章指輪、宝石の指輪、ルビーの指輪、装身具、アクセサリー、ring、signet ring
- 向く: 卓の上の指輪を大きく見せてから手に取る場面、指輪を渡して相手が指にはめる贈り物の場面
- 向かない: 指にはめた指輪を大写しで見せる場面（はめると、人を撮っても指輪を狙っても見分けられない）
- 置き方: `stages/room`（机はそのまま）の置き場 `table-middle` に指輪、`behind-table` と `behind-table-beside` に2人
- 撮り方: 指輪を狙った真上からの顔だけの寄りで、卓の上の輪と石が分かる。床の指輪は斜めから撮ると点のようで、握った指輪は手に隠れる
- 時間: はめるのは約5秒
- 撮り方: 相手の指にはめるときは、受ける人が左手を前に差し出す。ひざから上の寄りで2人の手元が見える
- 近い物: `props/bracelet` は手首にはめる腕輪

| 値 | 姿 |
| --- | --- |
| `stone`: `none` | 石の無い輪 |
| `stone`: `round`・`square`・`oval` | 爪で留めた石。真上からは3つとも同じに見える |
| `stone`: `signet` | 石の代わりに、平たい台 |
| `profile`: `twisted` | 輪の縁が波打つ |

色だけの値: `metal` は `silver`・`rose-gold`・`brass`・`black-steel`、`gem` は `ruby`（赤）・`sapphire`（青）・`emerald`（緑）・`pearl`（白）・`amber`。

卓の指輪を見せ、男性が手に取って渡し、受け取った人が指にはめる台本。

```json
{ "format": 2, "title": "指輪を贈る", "seed": 1,
  "stages": {"here": {"name": "部屋", "like": "room"}},
  "cast": [{"id": "ben", "name": "健", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}},
    {"id": "ann", "name": "文子", "person": {"seed": 7, "sex": 0, "age": 40, "costume": "today.everyday"}}],
  "props": [{"id": "ring", "name": "指輪", "prop": "ring", "values": {"stone": "round", "gem": "ruby", "stoneSize": 0.009, "wide": 0.006}}],
  "scenes": [{ "id": "s1", "title": "指輪を贈る", "stage": "here", "time": "day", "seen": "as-film",
    "begins": {"at": {"ben": "behind-table", "ann": "behind-table-beside", "ring": "table-middle"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ring", "size": "close", "height": "above"}, {"id": "e2", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ben", "size": "knees", "with": "ann"}, {"id": "e4", "do": "pickUp", "who": "ben", "what": "ring"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ben", "size": "knees", "with": "ann"}, {"id": "e6", "do": "give", "who": "ben", "what": "ring", "to": "ann"}, {"id": "e7", "do": "say", "who": "ben", "text": "受け取ってください。"}] },
      { "id": "b4", "events": [{"id": "e8", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e9", "do": "use", "who": "ann", "what": "ring", "how": "put-on"}] },
      { "id": "b5", "events": [{"id": "e10", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e11", "do": "say", "who": "ann", "text": "ありがとう。大切にします。"}] }] }] }
```

- 石の無い銀の輪にする: `ring` の `values` を `{ "stone": "none", "metal": "silver", "wide": 0.006 }` にする
- 青い石にする: `ring` の `values` の `gem` を `"sapphire"` にする

<!-- 確かめた版 1-91d0b8 -->
