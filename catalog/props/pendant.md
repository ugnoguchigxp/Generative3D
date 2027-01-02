# 首飾り（ペンダント・真珠・管玉と勾玉）

首から胸へ掛ける、輪の直径が十数 cmの首飾り。初めは細い金の鎖で、下に小さなしずくの飾りが下がる。淡い平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 勾玉、まがたま、管玉、弥生の首飾り、ペンダント、ネックレス、首かざり、真珠の首飾り、十字架の首飾り、ロザリオ風の十字架、チョーカー、装身具、アクセサリー、ジュエリー、形見、jewelry、宝石店、pendant、necklace、pearls、choker
- 向く: 母が自分の首飾りを外して子の首にかけ、贈る場面、形見の首飾りを着けた人が由来を話す場面
- 向かない: 幅の広い金の首飾りを手に掲げて客に見せる神話の場面は `props/necklace`
- 置き方: 初めから着けるときは、置き場に人の名前を書く。かけ合う2人は `stages/room`（机を無し）の `floor-middle` と `floor-middle-beside`
- 撮り方: 人を狙う胸までの寄りで、顔と首飾りが一緒に映る。細い鎖と小さな飾りは、全身では見分けにくい
- 撮り方: 初めの小さなしずくは胸までの寄りでも服に紛れる。飾りを見せるなら、`pendant` を `cross` か `round`、`pendantSize` を0.028にする
- 時間: 着ける動きは5.4秒、外して手に持つ動きは4.6秒
- 注意: 丸い飾りの `gem` を `ruby` にしても、胸までの寄りでは金色の丸に見え、赤は分からない
- 近い物: 手首の輪は `props/bracelet`

| 値 `kind` | 着けた姿（胸までの寄り） |
| --- | --- |
| `chain` | 細い鎖の輪 |
| `tube` | 弥生の首飾りを想定した円筒形の管玉の連なり。`pendant` が `magatama` なら胸元に曲がった勾玉が下がる。`gem` を `emerald`、`pendantSize` を0.028にすると、大きな緑の飾りになる |
| `pearls` | 白い玉の連なり。`gem` を `pearl`、`thick` を0.009にすると一番よく見える |
| `choker`・`collar` | `thick` を0.011にすると、胸に垂れる金の幅広い帯。首には巻き付かない |

`metal` は色だけ。`gold`、`silver`（青灰）、`rose-gold`（赤茶）、`brass`（くすんだ褐色）、`black-steel`（黒）。

部屋で、母が首飾りを外し、ミアの首にかける台本。

```json
{ "format": 2, "title": "首にかける形見", "seed": 1,
  "stages": {"r": {"name": "部屋", "like": "room", "values": {"table": "none"}}},
  "cast": [
    {"id": "mom", "name": "母", "person": {"seed": 7, "sex": 0, "age": 42, "wear": {"necklace": "none"}, "costume": "today.everyday"}},
    {"id": "mia", "name": "ミア", "person": {"seed": 3, "sex": 0, "age": 19, "wear": {"necklace": "none"}, "costume": "today.everyday"}}],
  "props": [{"id": "pendant", "name": "首飾り", "prop": "pendant", "values": {"pendant": "cross", "pendantSize": 0.028}}],
  "scenes": [{ "id": "s1", "title": "首にかける形見", "stage": "r", "time": "day", "seen": "as-film", "begins": {"at": {"mom": "floor-middle", "mia": "floor-middle-beside", "pendant": "mom"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "mom", "with": "mia", "size": "knees"},
        {"id": "e2", "do": "use", "who": "mom", "what": "pendant", "how": "take-off"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "mom", "with": "mia", "size": "knees"},
        {"id": "e4", "do": "use", "who": "mom", "what": "pendant", "how": "put-on", "on": "mia"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "mia", "size": "chest"},
        {"id": "e6", "do": "say", "who": "mia", "text": "おばあちゃんの首飾りだね。"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "mom", "size": "chest"},
        {"id": "e8", "do": "say", "who": "mom", "text": "あなたが持っていて。"}] }] }] }
```

- 真珠にする: `values` を `{ "kind": "pearls", "thick": 0.009, "gem": "pearl", "pendant": "none" }` にする
- 丸い飾りにする: `pendant` を `"round"` にする

<!-- 確かめた版 3-e1a08d -->
