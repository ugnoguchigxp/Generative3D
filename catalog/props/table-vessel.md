# 食卓の器（湯飲み・汁の鉢・酒の杯）

焼き物の器で、値で小さな湯飲み、浅い汁の鉢、脚の付いた陶器の杯を選ぶ。初めは高さ約7 cmの濃い青緑の湯飲み。
片手で持ち、口へ運んで飲む。中に何か入ると液面が見える。面の平らな簡素な絵柄で、時代を限らない。

- 使える所: JSON の台本
- 別名: 茶の間の器、tea、器、うつわ、湯飲み、湯呑み、茶碗、お茶、お椀、碗、鉢、汁椀、杯、盃、酒器、食器、ワインの杯、wine、cup、bowl
- 向く: 座敷のもてなしや宴で、お茶や酒を飲む場面、杯を相手へ上げる乾杯の場面、机の器にやかんから茶を注ぐ場面
- 向かない: さじで食べる、料理を盛る場面。ごちそうの並ぶ画は `props/feast`。取っ手の付いたカップは `props/mug`
- 置き方: `stages/room` の机の `table-middle` に置き、飲む人は `behind-table`。畳の部屋（値 style を japanese）の机は低い座卓になる
- 撮り方: 手元と飲む所は胸までの寄り。全身では小さな点になる。座卓の上の器は、膝までだと画面の下に切れるので全身にする
- 撮り方: 中身の色は器を狙った上からの接写で分かる（湯飲みは緑、鉢は茶色、杯は暗い赤）
- 注意: 脚の付いた杯を傾ける間は、杯が飲む人の顔の一部を隠す

| 値 `kind` | 姿 |
| --- | --- |
| `tea`（初め） | 高さ約7 cmの濃い青緑の湯飲み |
| `soup` | 直径約14 cmの浅い灰白色の鉢 |
| `wine` | 直径約16 cmの、脚の付いた赤茶色の杯 |

座敷で湯飲みを取ってお茶を飲む台本。このまま動く。

```json
{ "format": 2, "title": "一服のお茶", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"style": "japanese", "table": "four"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}],
  "props": [{"id": "cup", "name": "湯飲み", "prop": "table-vessel", "values": {"kind": "tea"}}],
  "scenes": [{ "id": "s1", "title": "一服のお茶", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "behind-table", "cup": "table-middle", "ben": "behind-table-beside"}, "are": {"cup": "full"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "whole", "with": "ben"}, {"id": "e2", "do": "pickUp", "who": "ann", "what": "cup"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e4", "do": "use", "who": "ann", "what": "cup", "how": "drink"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e6", "do": "say", "who": "ann", "text": "いいお茶ですね。"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ann", "size": "whole", "with": "ben"}, {"id": "e8", "do": "putDown", "who": "ann", "what": "cup"}]} ] }] }
```

- 乾杯にする: `values` を `{ "kind": "wine" }` にし、`use` の `how` を `toast` にして `on` に相手を書く。台詞は「乾杯。」に替える

<!-- 確かめた版 1-0230e0 -->
