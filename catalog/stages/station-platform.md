# 駅のプラットホーム（日本と西洋）

線路の向こう側から見た駅のホーム。初めは現代の日本の駅で、木目の天井の平らな屋根、自動販売機、ベンチ、駅名標、右に跨線橋への階段があり、奥に木立が見える。黄色い点字ブロックが端に沿って伸びる。

- 使える所: JSON の台本
- 別名: 駅のホーム、プラットフォーム、停車場、鉄道の駅、乗り場、線路沿い、日本の駅、西洋の駅、昔の駅、汽車を待つ場所、railway platform、train station
- 向く: ベンチに腰掛けて電車を待つ場面。ホームに立つ二人が向き合って話す場面
- 向かない: 乗客の乗り降りを演じる場面。車両だけの到着と発車には `props/commuter-train` を `rail-car` に置く
- 置き方: 座る人は `bench` に立たせて `bench-seat` に座らせ、相手は `bench-beside`。ホームで待つ人は `waiting`。二人の後ろは木立と柵
- 撮り方: ベンチは `at-the-bench`、線路の伸びる奥行きは `along-the-platform`。車両の引き戸はホーム側の `from-platform`
- 値 `land` を `west` にすると、枝分かれした柱の透けた屋根、灰色の板の塀、青いベンチになる。駅名は値 `name` に書くと出る（省くと読めない記号）
- 近い物: 改札と切符の窓口は `stages/station-hall`、駅舎の表は `stages/station-front`

アンがベンチに座り、隣に立つベンと向き合う台本。このまま動く。

```json
{"format": 2, "title": "ベンチで電車を待つ", "seed": 1, 
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}}, {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}], 
  "props": [], 
  "scenes": [{"id": "s1", "title": "ベンチで電車を待つ", "stage": "station-platform", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "bench", "ben": "bench-beside"}, "faces": {"ben": "ann"}}, "beats": [
    {"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "at-the-bench"}, {"id": "e2", "do": "wait", "long": "short"}]},
    {"id": "b2", "events": [{"id": "e3", "do": "shot", "shot": "at-the-bench"}, {"id": "e4", "do": "sit", "who": "ann", "on": "bench-seat"}]},
    {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "with": "ben"}, {"id": "e6", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 7-1255c0 -->
