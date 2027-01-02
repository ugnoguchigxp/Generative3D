# 泉のある、南欧の古い石の町の広場

石畳の広場の三方を、瓦屋根と鎧戸の窓の石の家が囲む。奥に水の落ちる泉があり、並木、ガス灯、ベンチ、植木鉢、くず入れ、机と腰掛けが置かれている。

- 使える所: JSON の台本
- 別名: 石の町、広場、町の中心、噴水のある広場、ヨーロッパの町、南欧、古い町並み、石畳、旧市街、カフェの前、並木の広場、town square、plaza、fountain
- 向く: 旅立つ二人が泉の前のベンチで別れを惜しむ場面。町の人が待ち合わせをして立ち話をする場面。雨の広場の場面
- 向かない: 家の中で話す場面（扉は開かない）。部屋は `stages/room`
- 置き方: 座るなら `bench` と `bench-beside` へ歩いて `bench-seat`・`bench-seat-beside` に座る。歩き始めは `left` と `right`
- 人の後ろ: ベンチの二人の後ろは泉と石の家、並木とガス灯
- 撮り方: 座った二人は `at-the-bench` で泉ごと写る。話す顔は相手の肩越しか胸までの寄り
- 値: 家（`town`）、遠くの景色（`beyond`）、真ん中の物（`centre`）、地面（`floor`）などを作品の舞台で替えられる
- 時間: 雨の日は空が暗くなり、濡れた石畳に水たまりができる
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする。`winter` で葉が落ちる
- 近い物: 散歩の景色から切り出した石畳の広場は `stages/stone-square`、海を背にする広場は `stages/seaside-town`

二人がベンチへ歩いて座り、別れを話す台本。このまま動く。

```json
{ "format": 2, "title": "広場のベンチで", "seed": 1,
  "cast": [
    {"id": "anna", "name": "アンナ", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "gaslight.lady"}},
    {"id": "marco", "name": "マルコ", "person": {"seed": 2, "sex": 1, "age": 45, "costume": "gaslight.gentleman"}} ],
  "props": [],
  "scenes": [
    {"id": "s1", "title": "広場", "stage": "stone-town", "time": "day", "seen": "as-film", "begins": {"at": {"anna": "left", "marco": "right"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "anna", "to": "bench"},
        {"id": "e3", "do": "walk", "who": "marco", "to": "bench-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "shot": "at-the-bench"},
        {"id": "e5", "do": "sit", "who": "anna", "on": "bench-seat"},
        {"id": "e6", "do": "sit", "who": "marco", "on": "bench-seat-beside"} ] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "shot": "at-the-bench"},
        {"id": "e8", "do": "look", "who": "anna", "at": "marco"},
        {"id": "e9", "do": "say", "who": "anna", "text": "この泉の町とも、今日でお別れね。"} ] },
      { "id": "b4", "events": [
        {"id": "e10", "do": "shot", "on": "marco", "size": "chest"},
        {"id": "e11", "do": "say", "who": "marco", "text": "また春に、ここで会いましょう。"} ] } ] }] }
```

- 雨の日にする: 場面に `"weather": "rain"` を足す

<!-- 確かめた版 2-103e69 -->
