# 船の甲板（戸口と手すりと海）

海に浮かぶ船の上甲板で、丸窓と救命浮き輪の付いた甲板室の戸口と、白い手すりがある。初めは外輪と2本の煙突を持つ蒸気船で、板張りの床と木の甲板室。値 `kind` で客船、タンカー、帆船などに変わる。

- 使える所: JSON の台本
- 別名: デッキ、船の上、船上、客船の甲板、蒸気船の上、帆船の甲板、船の手すり、船旅、航海中、船出、ship deck、on board、ocean voyage
- 向く: 手すりのそばで、海の見える甲板で話す場面。戸口から甲板へ出て来る場面。船全体を海から見せる場面
- 向かない: 舵を握る、双眼鏡で前を見るなどの操船の場面は `stages/ship-bridge`
- 置き方: 出て来る人は `deck-door`、海を見る人は `deck-rail` と `deck-rail-beside`。二人の後ろは、戸口側なら甲板室、手すり側なら海と手すり
- 撮り方: 船全体は `whole-ship`、手すり越しは `by-handrail`。`above` は床と甲板室の端を見下ろす。手すりの近くの人は、白い柱と手すりが手前を横切る
- 近い物: 海上の船だけを見せるなら `stages/ship-outside`

| `kind` | 甲板の姿 |
| --- | --- |
| `steamer`（初め）、`ocean-steamer`、`cable-steamer` | 板張りの床に、木の甲板室 |
| `liner`、`tanker` | 白い甲板室。タンカーは赤い床 |
| `iwo-jima`、`cruiser` | 灰色の甲板室。`iwo-jima` は広い飛行甲板と水密扉 |
| `trawler` | 小さな白い甲板室と薄緑の床 |
| `barque`、`carrack`、`ship-of-the-line` | 木の甲板室と木の舷 |
アンが戸口から手すりへ歩いて行き、手すりの脇のベンと並ぶ台本。このまま動く。

```json
{"format": 2, "title": "手すりで海を見る", "seed": 1, 
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}}, {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}], 
  "props": [], 
  "scenes": [{"id": "s1", "title": "手すりで海を見る", "stage": "ship-deck", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "deck-door", "ben": "deck-rail-beside"}}, "beats": [
    {"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "wide"}, {"id": "e2", "do": "wait", "long": "short"}]},
    {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "whole"}, {"id": "e4", "do": "walk", "who": "ann", "to": "deck-rail"}]},
    {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "with": "ben"}, {"id": "e6", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 2-90f348 -->
