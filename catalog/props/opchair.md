# 治療の大きないす（1840年代の歯医者の赤いいす）

木の枠に赤いえんじ色の張りを付けた、背の高いひじ掛けいす。背の上に小さな頭当てが棒で立つ。1840年代の歯医者や外科医のいすで、高さは約1.46 m。背の裏は板張り。

- 使える所: JSON の台本
- 別名: 歯医者のいす、歯科のいす、昔の診察台、手術いす、治療いす、肘掛けいす、いす、歯を抜くいす、家具、医療、dentist chair、surgeon chair、operating chair
- 向く: 昔の歯医者で、患者がいすにすわり、歯をぬかれるのを待つ場面。だれもすわらないいすを映す画
- 向かない: 今の歯医者の場面。`props/dentchair` を使う
- 置き方: `stages/room` の `floor-middle` に置き、すわる人も `floor-middle` にする。`stages/room` で向きを指定しないと背の裏が映る
- 撮り方: すわった人はひざから上か胸までの寄り。いすだけの接写は背の板が画面をふさぐ

患者がいすにすわり、いすの上で心を決める台本。

```json
{ "format": 2, "title": "古い治療のいす", "seed": 1, "stages": {"old": {"name": "昔の診療所", "like": "room", "values": {"style": "western", "lamp": "candles", "wide": 7, "deep": 5.6, "high": 3.2, "wallStuff": "sage-wall", "floorStuff": "herring-floor", "table": "none"}}}, "cast": [{"id": "wells", "name": "ウェルズ", "person": {"seed": 18440, "sex": 1, "age": 29, "costume": "gaslight.gentleman"}}, {"id": "riggs", "name": "リッグス", "person": {"seed": 18508, "sex": 1, "age": 34, "costume": "gaslight.gentleman"}}], "props": [{"id": "chair", "name": "治療のいす", "prop": "opchair"}],
  "scenes": [{ "id": "s1", "title": "古い治療のいす", "stage": "old", "time": "day", "seen": "as-film", "begins": {"at": {"chair": "floor-middle", "wells": "floor-middle", "riggs": "floor-middle-beside"}, "faces": {"riggs": "wells"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "wells", "size": "knees"}, {"id": "e2", "do": "sit", "who": "wells", "on": "chair", "already": true}, {"id": "e3", "do": "say", "who": "wells", "text": "さあ、始めてくれ。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "wells", "size": "chest"}, {"id": "e5", "do": "feel", "who": "wells", "mood": "grave"}, {"id": "e6", "do": "wait", "long": "usual"}]},
      {"id": "b3", "events": [{"id": "e7", "do": "shot", "on": "wells", "size": "whole"}, {"id": "e8", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-39ee61 -->
