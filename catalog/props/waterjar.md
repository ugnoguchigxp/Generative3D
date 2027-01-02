# 水がめ（取っ手が二つの、素焼きのかめ。赤や青の帯）

取っ手が二つある、口の広い素焼きのかめで、胴に赤か青の帯が一本ある。高さ約30 cmで、人は両手で抱える。上から寄ると、口の中に水色の水面が見える。タルムードの「二人で水は一人分」の問題を描く話の小道具で、淡い平らな陰影の簡素な絵柄。

- 使える所: JSON の台本
- 別名: 水がめ、水瓶、水甕、かめ、甕、素焼きのかめ、土器、水を入れる器、水の器、空の水がめ、ひびの入った水がめ、水が減る、アンフォラ、water jar、clay jar、jug、amphora
- 向く: 砂漠（desert）の道で、旅の二人が一人分の水を手渡す、渡し合う場面、口の中の水が無くなっていくのを上から見せる場面
- 向かない: かめから直接飲む、注ぐ場面（器の `props/mug` と交互に見せる）。割れる場面（`props/brokenjar`）
- 置き方: `stages/sand-road` で、持つ人は `road-middle`、相手は `road-middle-beside`。初めから持たせるには、水がめの置き場を持つ人にする
- 撮り方: 持つ姿は膝上の寄り。胸までの寄りは、持った水がめの下が切れる。水の有無は、水がめを顔だけの寄りで上から撮る。横からは分からない
- 時間: 値 `sinks` は開く合図から約8秒で水が無くなる。持ったままでは合図を出せないので、地面に置いてから出す
- 近い物: 道ばたの小屋に二つ並んで動かせないのは `props/roadjars`。運んで動かす物なら `props/packdonkey`（ろばが下げた水がめ）

| 値 `does` | 姿 |
| --- | --- |
| `brims` / `brims-blue` | 水がいっぱい。帯は赤 / 青 |
| `sinks` | 赤い帯。合図の後、水面が下がって空になる |
| `dry` | 赤い帯で、空（口の中が暗い） |
| `plain` / `plain-dry` | 帯が無い。水がいっぱい / 空 |
| `cracked` | 帯が無く、空。横にひびの線があり、その下に水がもれた濃い跡がある |

旅の二人が水がめを手渡し、水を上から見る台本。

```json
{ "format": 2, "title": "水を渡す", "seed": 1,
  "cast": [{"id": "yona", "name": "ヨナ", "person": {"seed": 8101, "sex": 1, "age": 31, "costume": "ancient.traveller", "wear": {"slung": "none"}, "hair": {"hat": "none"}}}, {"id": "shimon", "name": "シモン", "person": {"seed": 8102, "sex": 1, "age": 31, "costume": "ancient.traveller", "wear": {"slung": "none"}, "hair": {"hat": "none"}}}],
  "props": [{"id": "jar", "name": "水がめ", "prop": "waterjar", "values": {"does": "brims"}}],
  "scenes": [{"id": "s1", "title": "水を渡す", "stage": "sand-road", "time": "day", "seen": "as-film", "begins": {"at": {"yona": "road-middle", "shimon": "road-middle-beside", "jar": "yona"}, "faces": {"yona": "shimon", "shimon": "yona"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "yona", "size": "knees", "with": "shimon"}, {"id": "e2", "do": "give", "who": "yona", "what": "jar", "to": "shimon"}, {"id": "e3", "do": "say", "who": "yona", "text": "シモン。君が、飲んで。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "shimon", "size": "knees", "with": "yona", "from": "side"}, {"id": "e5", "do": "say", "who": "shimon", "text": "半分ずつに、しよう。"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "jar", "size": "close", "height": "high"}, {"id": "e7", "do": "wait", "long": "long"}]},
      {"id": "b4", "events": [{"id": "e8", "do": "shot", "on": "shimon", "size": "knees", "with": "yona", "from": "side"}, {"id": "e9", "do": "look", "who": "yona", "at": "shimon"}, {"id": "e10", "do": "say", "who": "yona", "text": "……わかった。"}]}] }] }
```

- 青い帯にする: `jar` の `values` を `{ "does": "brims-blue" }` にする
- ひびの入った空のかめにする: `values` を `{ "does": "cracked" }` にする
- 水を減らす: `values` を `sinks` にし、b2 の終わりでシモンが `putDown`、b3 で `comeOpen`。同じ寄りの拍を4つ足す

<!-- 確かめた版 2-2b7c01 -->
