# 女神の首飾り（金の幅広い首輪、赤い石と琥珀の下げ飾り）

金の幅広い半月形の首輪に、赤い石と琥珀色の石が並び、下の縁にしずく形の飾りが下がる。差し渡し約30 cm。手に持つ形と首に着けた形があり、北欧神話のフレイヤの首飾りの話で使う作り物。

- 使える所: JSON の台本
- 別名: 首飾り、ネックレス、首輪、金の首飾り、宝飾品、装身具、アクセサリー、宝石、宝物、北欧神話の神具、ブリーシンガメン、フレイヤの首飾り、琥珀の首飾り、贈り物、necklace、collar、jewel、Brisingamen、Brísingamen
- 向く: フレイヤがブリーシンガメンを両手で外す場面、借りた首飾りを花嫁が着けてもらう場面
- 向かない: ひもが切れて石が散らばる場面
- 置き方: 身に着けて始めるなら、場面の初めの置き場を人にする。`stages/room` なら人は `floor-middle` と `floor-middle-beside`
- 撮り方: 外すときは胸まで寄ると石が見える。手を下げ切ると下端が切れる。花嫁に着ける間は二人の全身を入れ、立ち上がってから胸まで寄る
- 近い物: 細い鎖に飾りを下げる首飾りは `props/pendant`、顔にかける花嫁の布は `props/veil`

首飾りを外して、もう一人に着ける台本。このまま動く。

```json
{ "format": 2, "title": "首飾りを貸す", "seed": 1,
  "stages": {"hall": {"name": "館", "like": "room", "values": {"style": "medieval", "wide": 8, "deep": 6.4, "high": 3.4, "table": "none"}}},
  "cast": [{"id": "freyja", "name": "フレイヤ", "person": {"seed": 3020, "sex": -1, "age": 28, "costume": "medieval.noblewoman", "wear": {"necklace": "none"}}}, {"id": "bride", "name": "花嫁", "person": {"seed": 3021, "sex": -1, "age": 24, "costume": "medieval.noblewoman", "wear": {"necklace": "none"}}}],
  "props": [{"id": "collar", "name": "首飾り", "prop": "necklace"}],
  "scenes": [{"id": "s1", "title": "館", "stage": "hall", "time": "day", "begins": {"at": {"freyja": "floor-middle", "bride": "floor-middle-beside", "collar": "freyja"}, "faces": {"freyja": "bride", "bride": "freyja"}}, "seen": "as-film",
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "freyja", "size": "chest"}, {"id": "e2", "do": "use", "who": "freyja", "what": "collar", "how": "take-off"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "bride", "size": "whole", "with": "freyja"}, {"id": "e4", "do": "use", "who": "freyja", "what": "collar", "how": "put-on", "on": "bride"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "bride", "size": "chest"}, {"id": "e6", "do": "say", "who": "bride", "text": "こんなに立派な首飾り、初めてです。"}] }] }] }
```

<!-- 確かめた版 3-a13d20 -->
