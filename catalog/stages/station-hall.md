# 駅の改札と待合室（切符の窓口と券売機）

駅舎の中で、橙色の天板の改札機、切符の窓口、2台の券売機、壁の案内板、4人掛けの待合ベンチがある。床は灰色の石張り。ガラスの外に木立とホームが見える。初めは現代の日本の駅。

- 使える所: JSON の台本
- 別名: 改札口、駅の構内、待合室、切符売り場、券売機の前、駅舎の中、駅の窓口、鉄道の駅、ticket gate、station concourse、waiting room
- 向く: 改札の前で物を手渡して見送る場面。切符の窓口の前で二人が話す場面
- 向かない: ホームで電車を待つ場面は `stages/station-platform`。電車は作らない
- 置き方: 二人は `hall-middle` と `hall-middle-beside`。改札を通る人は `before-gate` へ歩かせる
- 撮り方: 改札は `at-the-gates`、窓口は `at-the-ticket-window`、ベンチは `at-the-bench`。引き（`wide`）で改札、窓口、ベンチが一度に入る
- 値 `land` を `west` にすると、ベンチが青くなり、改札の脇に赤い箱が立つ
- 近い物: 駅舎の表の広場は `stages/station-front`

改札の前で、アンがベンに手紙を手渡し、ベンが改札へ向かう台本。このまま動く。

```json
{"format": 2, "title": "改札の前で手紙を渡す", "seed": 1, 
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}}, {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}], 
  "props": [{"id": "note", "name": "手紙", "prop": "letter"}], 
  "scenes": [{"id": "s1", "title": "改札の前で手紙を渡す", "stage": "station-hall", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "hall-middle", "ben": "hall-middle-beside", "note": "ann"}, "faces": {"ann": "ben", "ben": "ann"}}, "beats": [
    {"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "wide"}, {"id": "e2", "do": "wait", "long": "short"}]},
    {"id": "b2", "events": [{"id": "e3", "do": "shot", "shot": "medium"}, {"id": "e4", "do": "give", "who": "ann", "what": "note", "to": "ben"}]},
    {"id": "b3", "events": [{"id": "e5", "do": "shot", "shot": "at-the-gates"}, {"id": "e6", "do": "walk", "who": "ben", "to": "before-gate"}]}]}]}
```

<!-- 確かめた版 1-d4c26e -->
