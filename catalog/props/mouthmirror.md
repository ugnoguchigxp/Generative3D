# 歯医者の口の中を見る鏡（デンタルミラー）

細い金属の柄の先に、小さな丸い鏡が付く。長さ0.2 m で、床に置くと線のようにしか見えない。今の歯医者の道具。

- 使える所: JSON の台本
- 別名: デンタルミラー、歯科用ミラー、歯鏡、口鏡、小さな鏡、歯医者の鏡、歯医者の道具、歯科器具、医療の道具、検診、歯の健診、dental mirror、mouth mirror、dentist mirror、checkup
- 向く: 今の歯医者さんが、いすに座った人の口の中を見る場面
- 向かない: 鏡に映った歯を大きく見せる画。鏡は差し渡し0.02 m ほどで、人と一緒の寄りでは点になる
- 置き方: `stages/room`（机を無し）で、患者と歯医者のいす（`props/dentchair`）を `floor-middle`、歯医者を `floor-middle-beside` に置く
- 撮り方: 2人の膝までの寄りで、鏡を口へ向ける姿勢が分かる。鏡そのものは小さく、形は読みにくい
- 注意: 使い終えて歯医者が向きを戻すと、鏡は体の陰に隠れる
- 近い物: 歯を抜く道具は `props/toothpliers`

歯医者さんが、いすの患者さんの口の中を見る台本。

```json
{ "format": 2, "title": "歯医者さんが口の中を見る", "seed": 1,
  "stages": {"modern": {"name": "今の歯医者さん", "like": "room", "values": {"style": "western", "lamp": "flush", "wide": 7, "deep": 5.6, "high": 2.7, "windows": 2, "wallStuff": "white-wall", "floorStuff": "oak-floor", "lamps": 2, "table": "none"}}},
  "cast": [{"id": "dentist", "name": "歯医者さん", "person": {"seed": 6, "sex": 0, "age": 40, "costume": "work.doctor"}}, {"id": "patient", "name": "患者さん", "person": {"seed": 8, "sex": 1, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "dentchair", "name": "歯医者のいす", "prop": "dentchair"}, {"id": "mirror", "name": "口の中を見る鏡", "prop": "mouthmirror"}],
  "scenes": [{ "id": "s1", "title": "歯医者さんが口の中を見る", "stage": "modern", "time": "day", "seen": "as-film", "begins": {"at": {"dentchair": "floor-middle", "patient": "floor-middle", "dentist": "floor-middle-beside", "mirror": "dentist"}, "faces": {"dentist": "patient"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "patient", "size": "knees", "with": "dentist"}, {"id": "e2", "do": "sit", "who": "patient", "on": "dentchair", "already": true}, {"id": "e3", "do": "use", "who": "dentist", "what": "mirror", "how": "treat", "on": "patient"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "patient", "size": "knees", "with": "dentist"}, {"id": "e5", "do": "wait", "long": "long"}]}] }] }
```

<!-- 確かめた版 1-68d91f -->
