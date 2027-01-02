# 駅前の広場と駅舎の入り口の階段

駅舎の前の石畳の広場。ガラス張りの平屋の駅舎に、手すりの付いた段とスロープで上がる。段の両脇にベンチがあり、駅舎の中に改札、奥に木立と丘が見える。初めは現代の日本の駅。

- 使える所: JSON の台本
- 別名: 駅の前、駅舎の入り口、駅前ロータリー、駅の階段、待ち合わせ場所、鉄道の駅、駅の玄関口、スロープのある入り口、station entrance、station square
- 向く: 段の下から駅へ上がって行く人を、残る人が見送る場面。駅の前で待ち合わせた二人が話す場面
- 向かない: 車やバスが走る駅前通り。この広場に車は無い（町の通りは `stages/shopping-street`）
- 置き方: 上がる人は `steps-foot` から `door` へ歩かせる。二人で話すなら `forecourt` と `forecourt-beside`。後ろに段と駅舎が入る
- 撮り方: 引き（`wide`）で駅舎と段とベンチが入る。入り口は `at-the-door`。段を上がる人を狙った全身は、手すりが手前を横切る
- 値 `land` を `west` にすると、看板とベンチが青くなり、駅の後ろの屋根と塀が変わる
- 近い物: 中の改札は `stages/station-hall`、ホームは `stages/station-platform`

アンが段を上がって駅の入り口へ行く台本。このまま動く。

```json
{"format": 2, "title": "段を上がって駅へ入る", "seed": 1, 
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}}, {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}], 
  "props": [], 
  "scenes": [{"id": "s1", "title": "段を上がって駅へ入る", "stage": "station-front", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "steps-foot", "ben": "forecourt"}, "faces": {"ben": "ann"}}, "beats": [
    {"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "wide"}, {"id": "e2", "do": "wait", "long": "short"}]},
    {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "whole"}, {"id": "e4", "do": "walk", "who": "ann", "to": "door"}]},
    {"id": "b3", "events": [{"id": "e5", "do": "shot", "shot": "at-the-door"}, {"id": "e6", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-567d5c -->
