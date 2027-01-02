# 両手に載せて扱う刀と剣

反った刀か、まっすぐな両刃の剣。鞘に入った姿と抜き身があり、長さは約1 m（短刀にもできる）。柄は紺で、刃と柄の間に鍔が付く。両手のひらに寝かせて載せ、持ち運ぶ。面の平らな簡素な絵柄で、日本の刀にも昔話の剣にも見える。

- 使える所: JSON の台本
- 別名: 刀、日本刀、太刀、剣、つるぎ、宝剣、名刀、聖剣、侍の刀、騎士の剣、形見の刀、献上の刀、鞘入りの刀、短刀、脇差、懐剣、武器、sword、katana、北欧神話の神具、フレイの剣、フレイの魔剣、Freyr
- 向く: 師匠や主君が若者に金の鍔の剣を授ける場面。若者は両手で受け継ぐ。台に置かれた剣を手に取る。抜き身の剣を両手に載せて見せる
- 向かない: 抜く、構える、振る、斬る場面（鞘から抜く動きは無い）
- 向かない: 腰に差して歩く姿
- 置き方: 台と同じ立ち位置に置くと台の上に寝る。床にも置ける。床の刀は引きでは細い線にしか見えない
- 撮り方: 刀を狙った胸までの寄りで、柄から先まで大きく映る。人を狙うなら膝までか全身。人を狙った胸までの寄りは、刀が下で切れる
- 注意: 渡した後は、柄と鍔が渡した人の体に隠れる。鍔を見せる絵は、一人で持つ時に撮る
- 時間: 拾う、置くは約4秒、渡すのは約4秒
- 近い物: 片手で振る抜き身は `props/blade`、腰に着けるだけの剣は `props/scabbard`。こちらは両手で寝かせて持つ

| 値 | 姿 |
| --- | --- |
| `blade`: `curved` | 反った片刃。鍔は丸い |
| `blade`: `straight` | まっすぐな両刃。鍔は横に張る |
| `hilt` の `freyr` | 両手で授けるフレイの剣。反った鍔を見せるときは `blade` を `straight`、`metal` を `gold`、`sheath` を `none` にする。通常の鍔は `plain` |
| `sheath`: `none` | 鞘が無く、銀色の刃が出る |
| `long`: `0.5` | 短刀、脇差の長さ |

色だけの値: `sheath` は `lacquer` がほぼ黒、`lacquer-red` が赤茶、`walnut` が茶。`metal` は `iron` が黒っぽく、`brass`・`gold` が黄土色。

師匠が若者へ刀を渡す台本。このまま動く。

```json
{ "format": 2, "title": "刀を受け継ぐ", "seed": 1,
  "stages": { "dojo": { "name": "座敷", "like": "room", "values": { "style": "japanese", "table": "none" } } },
  "cast": [{ "id": "ken", "name": "若侍", "person": { "seed": 4, "sex": 1, "age": 22, "costume": "oldJapan.samurai" } },
    { "id": "sen", "name": "師匠", "person": { "seed": 3, "sex": 1, "age": 60, "costume": "oldJapan.samurai" } }],
  "props": [{ "id": "katana", "name": "刀", "prop": "sword", "values": { "sheath": "lacquer" } }],
  "scenes": [{ "id": "s1", "title": "座敷", "stage": "dojo", "time": "day", "seen": "as-film",
    "begins": { "at": { "sen": "floor-middle", "ken": "floor-middle-beside", "katana": "sen" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "sen", "with": "ken", "size": "knees" }, { "id": "e2", "do": "give", "who": "sen", "what": "katana", "to": "ken" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "katana", "size": "chest" }, { "id": "e4", "do": "wait", "long": "short" }] }] }] }
```

- 昔話の金の鍔の剣にする: `katana` の `values` を `{ "blade": "straight", "sheath": "none", "metal": "gold" }` にする

<!-- 確かめた版 2-35cedc -->
