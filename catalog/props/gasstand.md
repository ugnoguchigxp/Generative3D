# 笑気ガスの機械（歯医者のボンベと流量計の台）

車輪の付いた台に、青と白の二本のボンベを立て、上に目盛り二つとつまみ二つの箱を載せた物。箱の下から灰色の二本の管がV字に曲がって出る。高さは約1.2 mで、今の歯医者の物。

- 使える所: JSON の台本
- 別名: 笑気吸入器、笑気麻酔の装置、ガスの機械、ボンベ台、ガスボンベ、酸素ボンベ、流量計、歯科、歯医者、医療機器、nitrous oxide machine、laughing gas machine、gas cylinders
- 向く: 今の歯医者で、笑気の機械を映して使い方の注意を語る場面
- 向かない: マスクを着けて吸う姿。マスクは別の `props/nosemask`。人が持ち運ぶ画も作れない
- 置き方: `stages/room` の `behind-table`（机は無し）。人は `behind-table-beside` に立つと隣に並ぶ
- 撮り方: ひざから上の寄り。接写は管とボンベだけになり、目盛りの箱が切れる

歯医者が笑気の機械の横で説明する台本。

```json
{ "format": 2, "title": "笑気の機械", "seed": 1, "stages": {"clinic": {"name": "今の歯医者", "like": "room", "values": {"style": "western", "lamp": "flush", "wide": 7, "deep": 5.6, "high": 2.7, "wallStuff": "white-wall", "floorStuff": "oak-floor", "table": "none"}}}, "cast": [{"id": "dentist", "name": "歯医者", "person": {"seed": 18729, "sex": -1, "age": 41, "costume": "work.doctor"}}], "props": [{"id": "gas", "name": "笑気の機械", "prop": "gasstand"}],
  "scenes": [{ "id": "s1", "title": "笑気の機械", "stage": "clinic", "time": "day", "seen": "as-film", "begins": {"at": {"gas": "behind-table", "dentist": "behind-table-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "gas", "size": "knees", "with": "dentist"}, {"id": "e2", "do": "say", "who": "dentist", "text": "これが、笑気を出す機械です。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "gas", "size": "knees"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-220761 -->
