# ガスを吸うふくろ（木の吸い口が付いた袋）

卵の形にふくらんだ灰色がかった青緑の袋に、木の栓と吸い口が付く。高さ0.5 m で、床に置くと大人のすねほど。笑気ガスを吸う公開の会があった1844年ごろのアメリカの話のための物で、形や色は図のための作り。

- 使える所: JSON の台本
- 別名: ガス袋、ガスのふくろ、笑気ガス、笑うガス、亜酸化窒素、麻酔、吸入ふくろ、袋、気体を吸う道具、医療の道具、実験の道具、歯医者の麻酔、gas bag、laughing gas、nitrous oxide、inhaler
- 向く: ウェルズのような19世紀の人が、ふくろを相手に渡し、相手がガスを吸う場面
- 向かない: ふくろがしぼんだり、ふくらんだりするのを見せる場面。袋の形は吸う間も変わらない
- 置き方: `stages/room`（机を無し）の床。渡す2人は `floor-middle` と `floor-middle-beside`、ふくろは渡す人に持たせる
- 撮り方: 渡す所は2人の膝までの寄りで袋が見える。吸う間は袋が顔の大半を隠し、吸う人に寄った横からの胸の寄りでは顔がほぼ見えない
- 近い物: ガラスの球の形の吸入器は `props/etherglobe`

コルトンがクーリーにふくろを渡し、クーリーが吸う台本。

```json
{ "format": 2, "title": "ガスのふくろを渡して吸う", "seed": 1,
  "stages": {"clinic": {"name": "ウェルズの診療所", "like": "room", "values": {"style": "western", "switch": "none", "lamp": "candles", "window": "grid", "outside": "yard", "wide": 7, "deep": 5.6, "high": 3.2, "windows": 2, "wallStuff": "sage-wall", "dado": "timber-wall", "dadoHigh": 1, "floorStuff": "herring-floor", "lamps": 1, "table": "none"}}},
  "cast": [{"id": "colton", "name": "コルトン", "person": {"seed": 2, "sex": 1, "age": 30, "costume": "gaslight.gentleman"}}, {"id": "cooley", "name": "クーリー", "person": {"seed": 5, "sex": 1, "age": 30, "costume": "gaslight.worker"}}],
  "props": [{"id": "bag", "name": "ガスのふくろ", "prop": "gasbag"}],
  "scenes": [{ "id": "s1", "title": "ガスのふくろを渡して吸う", "stage": "clinic", "time": "day", "seen": "as-film", "begins": {"at": {"colton": "floor-middle-beside", "cooley": "floor-middle", "bag": "colton"}, "faces": {"colton": "cooley", "cooley": "colton"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "cooley", "size": "knees", "with": "colton"}, {"id": "e2", "do": "give", "who": "colton", "what": "bag", "to": "cooley"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "cooley", "size": "knees", "with": "colton"}, {"id": "e4", "do": "use", "who": "cooley", "what": "bag", "how": "breathe"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "cooley", "size": "knees", "with": "colton"}, {"id": "e6", "do": "wait", "long": "long"}]}] }] }
```

<!-- 確かめた版 1-0c2eb0 -->
