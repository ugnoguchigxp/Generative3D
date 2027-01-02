# 瓦屋根の町家と屋台、石灯籠のある日本の町の広場

砂利の広場を二階建ての瓦屋根の町家が三方から囲み、奥に白い屋根の屋台が1つ、両脇に石灯籠が並ぶ。背もたれの無い長い木の腰掛けと木があり、屋根の向こうに丘の森が見える。夕方は全体がだいだい色になり、灯籠と窓に灯がともる。昔の日本を思わせる作り物の景色。

- 使える所: JSON の台本
- 別名: 夏祭り、お祭り、縁日、祭りの広場、屋台、露店、宵宮、夕涼み、石灯籠の広場、江戸の町、城下町の広場、町家の通り、和の町並み、Japanese festival、matsuri
- 向く: 浴衣や着物の兄妹が、祭りの夕方に屋台を見つけて話し、腰掛けで休む場面。江戸の町の人の立ち話
- 向かない: 花火、盆踊り、人混みを見せる祭り（人は台本で出す分だけで、花火も提灯の列も無い）
- 置き方: 立ち話は `centre` と `centre-beside`、座る人は `bench` から `bench-seat`。屋台は奥の真ん中
- 人の後ろ: 町家の格子の壁と石灯籠。`at-the-bench` では屋台が腰掛けの脇に入る
- 撮り方: 歩きは `wide`、座る人は `at-the-bench` と全身の寄り、話す顔は胸までの寄り
- 値: 屋台を無くすなら値 centre を none、灯籠を無くすなら lamps を none にする
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする。`winter` で葉が落ちる
- 近い物: 城の門や石段を見せるなら `stages/japanese-castle`


兄と妹が夕方の広場で話し、兄が腰掛けで休む台本。このまま動く。

```json
{ "format": 2, "title": "夏祭りの夕べ", "seed": 1,
  "cast": [
    {"id": "sen", "name": "兄", "person": {"seed": 2, "sex": 1, "age": 24, "costume": "oldJapan.townsman"}},
    {"id": "mio", "name": "妹", "person": {"seed": 1, "sex": 0, "age": 18, "costume": "oldJapan.villager"}} ],
  "props": [],
  "scenes": [{ "id": "s1", "title": "夏祭りの夕べ", "stage": "festival-square", "time": "evening", "seen": "as-film",
    "begins": { "at": {"sen": "centre", "mio": "left"} },
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "mio", "to": "centre-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "mio", "size": "chest"},
        {"id": "e4", "do": "look", "who": "mio", "at": "sen"},
        {"id": "e5", "do": "say", "who": "mio", "text": "屋台が出ているよ。"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "sen", "size": "chest"},
        {"id": "e7", "do": "look", "who": "sen", "at": "mio"},
        {"id": "e8", "do": "say", "who": "sen", "text": "ひと回りしたら、帰ろうか。"} ] },
      { "id": "b4", "events": [
        {"id": "e9", "do": "shot", "shot": "wide"},
        {"id": "e10", "do": "walk", "who": "sen", "to": "bench"} ] },
      { "id": "b5", "events": [
        {"id": "e11", "do": "shot", "shot": "at-the-bench"},
        {"id": "e12", "do": "sit", "who": "sen", "on": "bench-seat"} ] },
      { "id": "b6", "events": [
        {"id": "e13", "do": "shot", "on": "sen", "size": "whole"},
        {"id": "e14", "do": "say", "who": "sen", "text": "その前に、少し休もう。"} ] } ] }] }
```

<!-- 確かめた版 2-57b858 -->
