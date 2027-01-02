# 海を見下ろす、港町の石畳の広場

白っぽい石板の広場の両脇に板張りの家が並び、奥は黒い手すりの向こうに海と水平線。手すりの前に背の高い松が一列に立ち、ベンチ、丸い街灯、植木鉢、小さな机がある。欧米の海辺の町を思わせる作り物の景色。

- 使える所: JSON の台本
- 別名: 海辺の町、港町、海の見える広場、海岸通り、テラス、展望広場、海沿いの町、岬の町、松のある広場、水平線の見える場所、船出、seaside town、harbor town、waterfront
- 向く: 海を背にしたベンチで船を待つ人と、見送りに来た人が話す場面。旅立つ前の別れ
- 向かない: 水際に下りたり舟に乗ったりする場面（海は手すりの向こうの遠景）。水に面した岸は `stages/stone-quay`、砂浜の島は `stages/lagoon-island`
- 置き方: 立ち話は `centre` と `centre-beside`、座る人は `bench` から `bench-seat`
- 人の後ろ: 海は引きと `at-the-bench` で見える。広場の中の人への胸までの寄りは、後ろが家や草地になることがある
- 撮り方: 歩きは `wide`、座って海を背にするのは `at-the-bench` と全身の寄り
- 値: 砂地の浜にするなら、値 town・border・trees・lamps を none、floor を sand にする
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする
- 近い物: 川に橋の架かる町は `stages/stone-bridge`


広場で話したあと、年配の人がベンチに座って船を待つ台本。このまま動く。

```json
{ "format": 2, "title": "海の見える広場", "seed": 1,
  "cast": [
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 24, "costume": "today.dress"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 60, "costume": "today.elder"}} ],
  "props": [],
  "scenes": [{ "id": "s1", "title": "海の見える広場", "stage": "seaside-town", "time": "day", "seen": "as-film",
    "begins": { "at": {"ben": "centre", "ann": "left"} },
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "ann", "to": "centre-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "ben", "size": "chest"},
        {"id": "e4", "do": "look", "who": "ben", "at": "ann"},
        {"id": "e5", "do": "say", "who": "ben", "text": "船は、夕方に出るよ。"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "shot": "wide"},
        {"id": "e7", "do": "walk", "who": "ben", "to": "bench"} ] },
      { "id": "b4", "events": [
        {"id": "e8", "do": "shot", "shot": "at-the-bench"},
        {"id": "e9", "do": "sit", "who": "ben", "on": "bench-seat"} ] },
      { "id": "b5", "events": [
        {"id": "e10", "do": "shot", "on": "ben", "size": "whole"},
        {"id": "e11", "do": "say", "who": "ben", "text": "船が出るまで、ここで待つとしよう。"} ] },
      { "id": "b6", "events": [
        {"id": "e12", "do": "shot", "on": "ann", "size": "chest"},
        {"id": "e13", "do": "look", "who": "ann", "at": "ben"},
        {"id": "e14", "do": "say", "who": "ann", "text": "手紙を、書きますね。"} ] } ] }] }
```

<!-- 確かめた版 2-d4407d -->
