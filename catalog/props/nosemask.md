# 鼻に当てる笑気のマスク（今の歯医者で、起きたまま吸うマスク）

鼻だけをおおう、小さな青緑色のマスク。耳のほうへ回る二本の灰色の管が付く。今の歯医者で笑気を吸うときの物で、平らな陰影の簡素な絵柄。

- 使える所: JSON の台本
- 別名: 鼻マスク、鼻のマスク、笑気マスク、笑気ガス、吸入マスク、酸素マスク風の鼻あて、マスク、歯科、歯医者、医療器具、nose mask、nasal mask、laughing gas mask、nitrous oxide mask
- 向く: 今の歯医者で、患者がいすにすわり、鼻にマスクを着けて治療を受ける場面。マスクを着けた患者の顔を映す画
- 向かない: 鼻と口をおおって眠らせる手術の場面。手術のマスク `props/airmask` を使う
- 置き方: `stages/room` で、人の名前に置くと始めから着けた姿になる
- 撮り方: 着けた顔は胸までの寄りか接写。床に置いた物は小さく、引きでは見えにくい
- 注意: 管は耳の後ろへ回る形で、笑気の機械にはつながらない。機械も見せるなら `props/gasstand` を別に置く

鼻のマスクを着けた患者が診察台にすわる台本。

```json
{ "format": 2, "title": "鼻のマスク", "seed": 1, "stages": {"clinic": {"name": "今の歯医者", "like": "room", "values": {"style": "western", "lamp": "flush", "wide": 7, "deep": 5.6, "high": 2.7, "wallStuff": "white-wall", "floorStuff": "oak-floor", "table": "none"}}}, "cast": [{"id": "dentist", "name": "歯医者", "person": {"seed": 18729, "sex": -1, "age": 41, "costume": "work.doctor"}}, {"id": "ken", "name": "ケン", "person": {"seed": 18746, "sex": 1, "age": 27, "costume": "today.everyday"}}], "props": [{"id": "chair", "name": "診察台", "prop": "dentchair"}, {"id": "mask", "name": "鼻のマスク", "prop": "nosemask"}],
  "scenes": [{ "id": "s1", "title": "鼻のマスク", "stage": "clinic", "time": "day", "seen": "as-film", "begins": {"at": {"chair": "floor-middle", "ken": "floor-middle", "mask": "ken", "dentist": "floor-middle-beside"}, "faces": {"dentist": "ken"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ken", "size": "chest"}, {"id": "e2", "do": "sit", "who": "ken", "on": "chair", "already": true}, {"id": "e3", "do": "say", "who": "dentist", "text": "鼻で、ゆっくり息をしてください。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "ken", "size": "close"}, {"id": "e5", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ken", "size": "chest"}, {"id": "e7", "do": "feel", "who": "ken", "mood": "relieved"}, {"id": "e8", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 2-55b4bf -->
