# 柵と大木のある、畑の中の土の道

緑の草地を土の道が奥へ延び、木の柵の向こうに畑と丸い木々が広がる。道の脇には大きな木が1本と、背もたれのある木のベンチが1つ。家は無い。どこの国とも決めていない、簡素な絵柄の田舎の景色。

- 使える所: JSON の台本
- 別名: 畑道、農道、あぜ道、田舎道、田園、野良道、野原の道、畑、農村の郊外、牧草地の道、一本木のある道、木陰のベンチ、countryside path、farm road
- 向く: 旅や散歩の途中、畑仕事の帰りに、道で立ち話をして木のそばのベンチに腰を下ろす場面。郊外で二人が出会う場面
- 向かない: 家の前や村の中の場面（まわりに家は無い）。村なら `stages/mud-village`、丸太の家の庭なら `stages/log-yard`
- 置き方: 立ち話は `on-the-path` と `on-the-path-beside`、奥から歩いて来る人は `further`、座る人は `bench` から `bench-seat`
- 人の後ろ: 引きでは柵と畑と木々。座った人を `at-the-bench` で撮ると、ベンチと大木の幹が入る
- 撮り方: 歩きは `wide`、座る動きは `at-the-bench`、話す顔はその人への胸までの寄り。座った人の全身の寄りは、足先に字幕がかかる
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする。`winter` で葉が落ちる
- 近い物: 林と湖の公園の道は `stages/city-park`


じいさんと娘が道で出会い、じいさんがベンチに座って話す台本。このまま動く。

```json
{ "format": 2, "title": "畑の道でひと休み", "seed": 1,
  "cast": [
    {"id": "gen", "name": "じいさん", "person": {"seed": 2, "sex": 1, "age": 68, "costume": "oldJapan.farmer"}},
    {"id": "mio", "name": "娘", "person": {"seed": 1, "sex": 0, "age": 22, "costume": "oldJapan.villager"}} ],
  "props": [],
  "scenes": [{ "id": "s1", "title": "畑の道でひと休み", "stage": "farmland", "time": "day", "seen": "as-film",
    "begins": { "at": {"gen": "on-the-path", "mio": "further"} },
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "mio", "to": "on-the-path-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "gen", "size": "chest"},
        {"id": "e4", "do": "look", "who": "gen", "at": "mio"},
        {"id": "e5", "do": "say", "who": "gen", "text": "少し、腰を下ろしていこう。"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "shot": "wide"},
        {"id": "e7", "do": "walk", "who": "gen", "to": "bench"} ] },
      { "id": "b4", "events": [
        {"id": "e8", "do": "shot", "shot": "at-the-bench"},
        {"id": "e9", "do": "sit", "who": "gen", "on": "bench-seat"} ] },
      { "id": "b5", "events": [
        {"id": "e10", "do": "shot", "on": "gen", "size": "whole"},
        {"id": "e11", "do": "say", "who": "gen", "text": "ここで、ひと休みだ。"} ] },
      { "id": "b6", "events": [
        {"id": "e12", "do": "shot", "on": "mio", "size": "chest"},
        {"id": "e13", "do": "look", "who": "mio", "at": "gen"},
        {"id": "e14", "do": "say", "who": "mio", "text": "麦の出来は、どうですか。"} ] } ] }] }
```

<!-- 確かめた版 2-6df1d9 -->
