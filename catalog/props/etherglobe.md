# エーテルを吸うガラスの球（吸入器）

底に少し液の入った、薄い青のガラスの球。上の首に木の吸い口があり、横に栓をした小さな口がある。高さ0.32 m。1846年のボストンの公開手術の話のための物で、形は図のための作り。

- 使える所: JSON の台本
- 別名: ガラスの球、吸入器、エーテル、麻酔、麻酔器、ガラスの瓶、フラスコ、医療の道具、実験の道具、手術の麻酔、薬を吸う、ether、inhaler、glass globe、anaesthetic
- 向く: 19世紀の医者が球を患者に渡し、患者が口を当てて吸う場面。机に置いた球を寄りで見せる画
- 向かない: 液を注いだり、こぼしたりする場面。できるのは持つ、置く、吸うだけ
- 置き方: `stages/room` の机の `table-middle` か、人に持たせる
- 撮り方: 2人の膝までの寄りで、渡す所も吸う所も球が見える。吸う間は球が口から鼻を隠す
- 近い物: 袋の形の物は `props/gasbag`

モートンがガラスの球を渡し、アボットが口を当てて吸う台本。

```json
{ "format": 2, "title": "ガラスの球を渡して吸う", "seed": 1,
  "stages": {"lecture": {"name": "ボストンの講義室", "like": "room", "values": {"style": "western", "switch": "none", "lamp": "candles", "window": "grid", "outside": "yard", "wide": 9.5, "deep": 9, "high": 5, "windows": 2, "windowHigh": 2, "windowLow": 1.6, "wallStuff": "cream-wall", "dado": "timber-wall", "dadoHigh": 1.3, "floorStuff": "dark-floor", "lamps": 6, "table": "none"}}},
  "cast": [{"id": "morton", "name": "モートン", "person": {"seed": 3, "sex": 1, "age": 30, "costume": "gaslight.gentleman"}}, {"id": "abbott", "name": "アボット", "person": {"seed": 7, "sex": 1, "age": 21, "costume": "gaslight.worker"}}],
  "props": [{"id": "globe", "name": "ガラスの球の吸入器", "prop": "etherglobe"}],
  "scenes": [{ "id": "s1", "title": "ガラスの球を渡して吸う", "stage": "lecture", "time": "day", "seen": "as-film", "begins": {"at": {"abbott": "floor-middle", "morton": "floor-middle-beside", "globe": "morton"}, "faces": {"morton": "abbott", "abbott": "morton"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "abbott", "size": "knees", "with": "morton"}, {"id": "e2", "do": "give", "who": "morton", "what": "globe", "to": "abbott"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "abbott", "size": "knees", "with": "morton"}, {"id": "e4", "do": "use", "who": "abbott", "what": "globe", "how": "breathe"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "abbott", "size": "knees", "with": "morton"}, {"id": "e6", "do": "wait", "long": "long"}]}] }] }
```

<!-- 確かめた版 1-5b578c -->
