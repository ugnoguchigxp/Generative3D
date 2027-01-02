# ロゼッタストーンの文字の写し（黒地に白い字の二枚の紙）

黒い地に白い字の紙が二枚並ぶ。左は古代エジプトの絵の文字で王名の輪も二つあり、右はギリシャ文字がびっしり並ぶ。
二枚で幅71 cm。1799年に見つかった石の文字を写し取った紙をもとにした物で、二枚に分けた形と文字の並びは図のための作り。

- 使える所: JSON の台本
- 別名: 拓本、写し、刷り物、石碑の写し、ヒエログリフ、象形文字、ギリシャ文字、解読、シャンポリオン、考古学、書斎の資料、Rosetta stone、rubbing、decipherment
- 向く: 学者が書斎の机で二つの文字を読み比べる場面、写しを上から大きく見せる画
- 向かない: 手に持って広げる場面（持てない）
- 置き方: `stages/room`（`style` は `western`、幅8・奥行き6・高さ3.2）の机の `table-middle` に置き、人は `behind-table` に立たせる
- 撮り方: 紙を狙う胸までの寄り（高め）で二枚の字が読める。低い所からは、机の縁に隠れて字が見えない
- 近い物: 石そのものは `props/rosetta`

机の上の二枚の写しを、学者が読み比べる台本。このまま動く。

```json
{ "format": 2, "title": "二枚の写し", "seed": 1,
  "stages": {"study": {"name": "書斎", "like": "room", "values": {"style": "western", "wide": 8, "deep": 6, "high": 3.2}}},
  "cast": [{"id": "champ", "name": "学者", "person": {"seed": 1790, "sex": 1, "age": 30, "costume": "gaslight.gentleman"}}],
  "props": [{"id": "it", "name": "石の写し", "prop": "stonecopy"}],
  "scenes": [{ "id": "s1", "title": "二枚の写し", "stage": "study", "time": "day", "seen": "as-film",
    "begins": {"at": {"champ": "behind-table", "it": "table-middle"}, "faces": {"champ": "it"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "champ", "size": "chest"},
        {"id": "e2", "do": "look", "who": "champ", "at": "it"},
        {"id": "e3", "do": "say", "who": "champ", "text": "絵の文字と、ギリシャ文字を比べよう。"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "on": "it", "size": "chest", "height": "high"},
        {"id": "e5", "do": "wait", "long": "long"} ] } ] }] }
```

<!-- 確かめた版 1-7aeb31 -->
