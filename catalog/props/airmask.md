# 手術のときに鼻と口をおおうマスク（麻酔の透明なマスク）

鼻と口を一緒におおう、淡い青緑色のマスク。太い管が一本、マスクの先から顔の横を通って頭の上へ回り、細いひもが耳へ延びる。今の病院で、眠らせて手術をするときの物。平らな陰影の簡素な絵柄。

- 使える所: JSON の台本
- 別名: 麻酔マスク、酸素マスク、呼吸マスク、吸入マスク、手術用マスク、マスク、全身麻酔、病院、手術室、医療器具、oxygen mask、anesthesia mask、anaesthetic mask、breathing mask
- 向く: 今の手術室で、寝台の人がマスクを着け、医師が声をかける場面
- 向かない: 歯医者で起きたまま鼻から吸う場面は `props/nosemask`
- 置き方: `stages/room` で、人の名前に置くと始めから着けた姿になる。寝台は `props/sickbed` の `today`
- 撮り方: 顔の接写か胸までの寄り

寝台でマスクを着けた人に、医師が声をかける台本。

```json
{ "format": 2, "title": "手術のマスク", "seed": 1, "stages": {"op": {"name": "手術室", "like": "room", "values": {"style": "western", "lamp": "flush", "wide": 6.5, "deep": 6, "high": 3, "wallStuff": "white-wall", "floorStuff": "slab-floor", "table": "none", "windows": 0, "lamps": 4}}}, "cast": [{"id": "yui", "name": "ユイ", "person": {"seed": 18814, "sex": -1, "age": 34, "costume": "today.everyday"}}, {"id": "doc", "name": "医師", "person": {"seed": 18797, "sex": 1, "age": 46, "costume": "work.doctor"}}], "props": [{"id": "bed", "name": "寝台", "prop": "sickbed", "values": {"thigh": "today"}}, {"id": "mask", "name": "マスク", "prop": "airmask"}],
  "scenes": [{ "id": "s1", "title": "手術のマスク", "stage": "op", "time": "day", "seen": "as-film", "begins": {"at": {"bed": "floor-middle-beside", "yui": "floor-middle-beside", "mask": "yui", "doc": "floor-middle"}, "faces": {"doc": "yui"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "yui", "size": "chest"}, {"id": "e2", "do": "sit", "who": "yui", "on": "bed", "already": true}, {"id": "e3", "do": "say", "who": "doc", "text": "ゆっくり息をしてください。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "yui", "size": "close"}, {"id": "e5", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-3eaa5c -->
