# 西部劇の町の大通り（酒場と保安官事務所）

乾いた広い通りの両側に、看板壁の木の家と板張りの歩道が奥まで並ぶ。酒場や保安官の英語の看板、幌馬車、電信柱があり、突き当たりの教会の向こうに赤い岩の台地が見える。1880年ごろのアメリカ西部を思わせる作り物。

- 使える所: JSON の台本
- 別名: 西部劇、ウエスタン、開拓時代の町、カウボーイの町、ガンマン、決闘の通り、サルーン、荒野の町、アメリカ西部、ゴールドラッシュ、wild west、frontier town、western street
- 向く: 二人が通りの真ん中と奥に離れて向き合う決闘の場面
- 向かない: 建物の中の酒場の場面（家の中には入れない。室内は `stages/room`）
- 置き方: 向き合う二人は `mid-street` と `down-the-street`
- 撮り方: 低い `low` は手前の人の背中が大きく、相手は遠く小さい。話す人は、その人への胸までの寄り。`at-the-left-porch` は酒場の扉、`at-the-right-porch` は手配書の貼られた戸口が大きく写る
- 値: 突き当たりの `end` は、教会 `church`（省いたとき）、駅舎 `depot`、何も無い `open` を選べる
- 注意: 置いてある幌馬車と馬車は動かない
- 近い物: いまの商店街の通りは `stages/shopping-street`

通りの手前の保安官と、奥のよそ者が向き合う台本。このまま動く。

```json
{ "format": 2, "title": "大通りで向き合う", "seed": 1,
  "cast": [
    {"id": "cole", "name": "保安官", "person": {"seed": 6, "sex": 1, "age": 45, "costume": "gaslight.worker"}},
    {"id": "rio", "name": "流れ者", "person": {"seed": 7, "sex": 1, "age": 30, "costume": "gaslight.worker"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "大通りで向き合う", "stage": "frontier-street", "time": "day", "seen": "as-film",
    "begins": {"at": {"cole": "mid-street", "rio": "down-the-street"}, "faces": {"cole": "rio", "rio": "cole"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "wait", "long": "long"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "shot": "low"},
        {"id": "e4", "do": "wait", "long": "long"} ] },
      { "id": "b3", "events": [
        {"id": "e5", "do": "shot", "on": "cole", "size": "chest"},
        {"id": "e6", "do": "say", "who": "cole", "text": "この町から、出ていってくれ。"} ] },
      { "id": "b4", "events": [
        {"id": "e7", "do": "shot", "on": "rio", "size": "chest"},
        {"id": "e8", "do": "look", "who": "rio", "at": "cole"},
        {"id": "e9", "do": "say", "who": "rio", "text": "日が暮れるまでは、ここにいる。"} ] } ] }] }
```

<!-- 確かめた版 2-b2154b -->
