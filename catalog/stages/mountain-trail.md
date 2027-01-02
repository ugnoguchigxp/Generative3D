# 松の生える山の尾根道

むき出しの土の道が山の尾根を曲がりながら続き、杭に渡した綱の向こうに松と杉、遠くに緑の山が見える。端から端まで24 m ある。

- 使える所: JSON の台本
- 別名: 尾根道、山道、峠道、登山道、山歩き、ハイキング、旅の道、松の山、稜線、mountain path、ridge trail、hiking
- 向く: 二人が山道を歩きながら話す場面。長い道を遠ざかる後ろ姿
- 向かない: 竹の中の道は `stages/bamboo-path`。砂漠の道は `stages/sand-road`、草原の道は `stages/plain-road`
- 置き方: 道の始めは `trail-start`、半ばは `trail-middle` と隣の `trail-middle-beside`、終わりは `trail-end`
- 人の後ろ: 半ばの二人の後ろは、綱の柵と松林、その上に遠い緑の山
- 撮り方: 話は `medium` と胸までの寄り。道の全体を見せる `wide` と `from-the-trail-end` では人がとても小さい
- 時間: `medium` は道の半ばを狙うので、遠くから歩く人は途中で画面の外から入る
- 近い物: 山の滝の前は `stages/waterfall-basin`

尾根の半ばで二人が話し、道の先へ歩いて行く台本。このまま動く。

```json
{ "format": 2, "title": "尾根道を歩く", "seed": 1,
  "cast": [{"id": "kai", "name": "かい", "person": {"seed": 2, "sex": 1, "age": 30, "costume": "oldJapan.villager"}},
    {"id": "saki", "name": "さき", "person": {"seed": 1, "sex": 0, "age": 24, "costume": "oldJapan.villager"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "尾根道を歩く", "stage": "mountain-trail", "time": "day", "seen": "as-film",
    "begins": {"at": {"kai": "trail-middle", "saki": "trail-middle-beside"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "medium"},
        {"id": "e2", "do": "look", "who": "kai", "at": "saki"},
        {"id": "e3", "do": "look", "who": "saki", "at": "kai"},
        {"id": "e4", "do": "say", "who": "kai", "text": "峠まで、あと半分だ。"}] },
      { "id": "b2", "events": [
        {"id": "e5", "do": "shot", "on": "saki", "size": "chest"},
        {"id": "e6", "do": "say", "who": "saki", "text": "谷が、ずっと下に見えるね。"}] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "on": "kai", "size": "chest"},
        {"id": "e8", "do": "say", "who": "kai", "text": "日が高いうちに、向こうへ着こう。"}] },
      { "id": "b4", "events": [
        {"id": "e9", "do": "shot", "shot": "wide"},
        {"id": "e10", "do": "walk", "who": "kai", "to": "trail-end"},
        {"id": "e11", "do": "walk", "who": "saki", "to": "trail-end-beside"}] } ] }] }
```

<!-- 確かめた版 1-12b0fe -->
