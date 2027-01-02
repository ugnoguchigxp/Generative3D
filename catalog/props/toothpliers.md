# 歯を抜くやっとこ（抜歯の鉗子）

鋼の長い2本の柄と短いくちばしを持つ、歯医者のやっとこ。長さ0.2 m で手に収まり、床に置くと小さくて見えにくい。19世紀の歯医者の話のための物で、形は図のための作り。

- 使える所: JSON の台本
- 別名: 抜歯鉗子、鉗子、やっとこ、ペンチ、歯抜き、歯を抜く道具、抜歯、歯医者の道具、歯科器具、医療の道具、金属の道具、pliers、pincers、forceps、tooth extraction
- 向く: 歯医者が、いすに座った人の歯を力を込めて抜く場面
- 向かない: くちばしが開いて閉じるのを大きく見せる場面。開閉の値や出来事は無い
- 置き方: `stages/room`（机を無し）で、座る人と治療のいす（`props/opchair`）を `floor-middle`、歯医者を `floor-middle-beside` に置く
- 撮り方: 2人の膝までの寄りで抜く手元が分かる。道具は小さく、床では線のようにしか見えない
- 注意: 抜き終えて歯医者が向きを戻すと、道具は体の陰に隠れる
- 近い物: 口の中をのぞく道具は `props/mouthmirror`

リッグスが、いすのウェルズの歯を抜く台本。

```json
{ "format": 2, "title": "奥歯を引きぬく", "seed": 1,
  "stages": {"clinic": {"name": "ウェルズの診療所", "like": "room", "values": {"style": "western", "switch": "none", "lamp": "candles", "window": "grid", "outside": "yard", "wide": 7, "deep": 5.6, "high": 3.2, "windows": 2, "wallStuff": "sage-wall", "dado": "timber-wall", "dadoHigh": 1, "floorStuff": "herring-floor", "lamps": 1, "table": "none"}}},
  "cast": [{"id": "wells", "name": "ウェルズ", "person": {"seed": 18440, "sex": 1, "age": 29, "costume": "gaslight.gentleman"}}, {"id": "riggs", "name": "リッグス", "person": {"seed": 4, "sex": 1, "age": 30, "costume": "gaslight.gentleman"}}],
  "props": [{"id": "chair", "name": "治療のいす", "prop": "opchair"}, {"id": "pliers", "name": "歯をぬく道具", "prop": "toothpliers"}],
  "scenes": [{ "id": "s1", "title": "奥歯を引きぬく", "stage": "clinic", "time": "day", "seen": "as-film", "begins": {"at": {"chair": "floor-middle", "wells": "floor-middle", "riggs": "floor-middle-beside", "pliers": "riggs"}, "faces": {"riggs": "wells"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "wells", "size": "knees", "with": "riggs"}, {"id": "e2", "do": "sit", "who": "wells", "on": "chair", "already": true}, {"id": "e3", "do": "use", "who": "riggs", "what": "pliers", "how": "pull", "on": "wells"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "wells", "size": "knees", "with": "riggs"}, {"id": "e5", "do": "wait", "long": "long"}]}] }] }
```

<!-- 確かめた版 1-c0c73d -->
