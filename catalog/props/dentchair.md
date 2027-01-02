# 今の歯医者の診察いす（ライトと器具の台が付いた治療台）

青緑色の座面と背もたれ、頭当てが付いた白い一本脚のいす。後ろに立つ柱から灯りのかさが上に張り出し、柱から器具をのせた小さな台が横に出る。今の歯医者の物で、高さは約2 m。

- 使える所: JSON の台本
- 別名: 歯科ユニット、歯医者のいす、歯科診療台、診察台、治療いす、デンタルチェア、いす、歯医者、歯科医院、病院、医療機器、dental chair、dentist chair
- 向く: 今の歯医者で、患者がいすにすわって手をあげる場面。歯医者と患者が治療の前に話す画
- 向かない: 昔の歯医者の場面。`props/opchair` を使う
- 置き方: `stages/room` の `floor-middle` に置き、すわる人も `floor-middle` にする。机は無しにする
- 撮り方: 全身かひざから上。いすだけの接写は背の裏が画面の大半を占める

患者がいすにすわり、手をあげて知らせる台本。

```json
{ "format": 2, "title": "手をあげる", "seed": 1, "stages": {"clinic": {"name": "今の歯医者", "like": "room", "values": {"style": "western", "lamp": "flush", "wide": 7, "deep": 5.6, "high": 2.7, "wallStuff": "white-wall", "floorStuff": "oak-floor", "table": "none"}}}, "cast": [{"id": "dentist", "name": "歯医者", "person": {"seed": 18729, "sex": -1, "age": 41, "costume": "work.doctor"}}, {"id": "ken", "name": "ケン", "person": {"seed": 18746, "sex": 1, "age": 27, "costume": "today.everyday"}}], "props": [{"id": "chair", "name": "診察台", "prop": "dentchair"}],
  "scenes": [{ "id": "s1", "title": "手をあげる", "stage": "clinic", "time": "day", "seen": "as-film", "begins": {"at": {"chair": "floor-middle", "ken": "floor-middle", "dentist": "floor-middle-beside"}, "faces": {"dentist": "ken"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ken", "size": "whole"}, {"id": "e2", "do": "sit", "who": "ken", "on": "chair", "already": true}, {"id": "e3", "do": "say", "who": "dentist", "text": "痛かったら、手をあげてくださいね。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "ken", "size": "knees"}, {"id": "e5", "do": "gesture", "who": "ken", "how": "raise-hand"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ken", "size": "chest"}, {"id": "e7", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-310726 -->
