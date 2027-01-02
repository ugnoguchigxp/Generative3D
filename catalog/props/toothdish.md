# 抜いた歯をのせた白い皿

浅い白い小皿に、抜いた奥歯が1本か7本のる。差し渡し0.17 m で、歯は実物より少し大きい。汚れや血は無い。1844年ごろの歯医者の話のための物。

- 使える所: JSON の台本
- 別名: 抜けた歯、抜いた歯、ぬいた歯、奥歯、歯の皿、歯医者、抜歯、七本の歯、乳歯、歯の標本、小皿の歯、tooth、teeth、extracted tooth、dentist、dish of teeth
- 向く: 歯医者が抜いた歯を、机の皿を寄りで映して見せる場面。一度に7本抜けたことを見せる画
- 向かない: 歯が皿に落ちる瞬間を見せる場面。できるのは持つ、置くだけで、歯は初めから皿にのっている
- 置き方: `stages/room`（机を無し）で、小さな机（`props/table`）と皿をどちらも `behind-table-beside` に置くと、皿が机にのる
- 撮り方: 皿に寄る接写を上から撮ると、歯を数えられる。膝までの寄りや床では歯が小さい点になる
- 近い物: 歯を抜く側の道具は `props/toothpliers`

机の皿にのった七本の歯を寄りで見せる台本。

```json
{ "format": 2, "title": "ぬいた歯が七本", "seed": 1,
  "stages": {"newhaven": {"name": "ニューヘイブンの診療所", "like": "room", "values": {"style": "western", "switch": "none", "lamp": "candles", "window": "grid", "outside": "yard", "season": "summer", "wide": 7, "deep": 5.6, "high": 3.2, "windows": 2, "wallStuff": "cream-wall", "dado": "sage-wall", "dadoHigh": 1, "floorStuff": "dark-floor", "lamps": 1, "table": "none"}}},
  "cast": [{"id": "colton", "name": "コルトン", "person": {"seed": 2, "sex": 1, "age": 60, "costume": "gaslight.gentleman"}}],
  "props": [{"id": "tray", "name": "小さな机", "prop": "table", "values": {"wide": 0.6, "deep": 0.45, "high": 0.78}}, {"id": "teeth", "name": "歯をのせた皿", "prop": "toothdish", "values": {"many": "seven"}}],
  "scenes": [{ "id": "s1", "title": "ぬいた歯が七本", "stage": "newhaven", "time": "day", "seen": "as-film", "begins": {"at": {"colton": "floor-middle-beside", "tray": "behind-table-beside", "teeth": "behind-table-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "teeth", "size": "knees"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "teeth", "size": "close", "height": "high"}, {"id": "e4", "do": "wait", "long": "long"}]}] }] }
```

- 歯を1本にする: `teeth` の `values` の `many` を `one` にする

<!-- 確かめた版 1-18f7fd -->
