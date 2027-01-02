# 背中に七の番号を付けた大きなミツバチの模型

黄色と黒の縞の腹、水色の羽、背中に「7」と書いた白い丸札と水色の点を付けた蜂が、木の台に立つ。
本物の蜂ではなく、人の背に近いほど大きい模型（高さ1.4 m）。調べた蜂を一匹ずつ見分ける印を見せる物で、動かない。

- 使える所: JSON の台本
- 別名: ミツバチ、蜜蜂、はち、蜂の模型、働き蜂、昆虫の模型、番号の付いた蜂、目印の付いた蜂、背番号の蜂、七番、博物館の展示、フリッシュ、bee、honeybee、marked bee、insect model
- 向く: 自然館や博物館で案内の人が蜂の模型を指さして、背中の印の付け方を説明する場面
- 向かない: 蜂が飛んだり踊ったりする場面（動かない）。花にとまる蜂は `props/beestem`、観察巣の踊りは `props/glasshive`
- 置き方: `stages/room` の机を無し（値 table を none）にした `floor-middle`、人は `floor-middle-beside`
- 撮り方: 膝までの寄りで蜂の背中の番号と点が読める。隣の人の胸の寄りは、蜂の脚や触角が手前に入る

案内の人が蜂の模型を紹介する台本。このまま動く。

```json
{ "format": 2, "title": "七番の蜂", "seed": 1,
  "stages": {"hall": {"name": "自然館", "like": "room", "values": {"wide": 9, "deep": 8, "high": 3, "table": "none"}}},
  "cast": [
    {"id": "guide", "name": "案内の人", "person": {"seed": 7125, "sex": -1, "age": 24, "costume": "today.everyday"}}],
  "props": [{"id": "seven", "name": "七番の蜂の模型", "prop": "markedbee"}],
  "scenes": [{ "id": "s1", "title": "自然館", "stage": "hall", "time": "day", "seen": "as-film",
    "begins": {"at": {"seven": "floor-middle", "guide": "floor-middle-beside"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "seven", "size": "whole", "with": "guide"},
        {"id": "e2", "do": "look", "who": "guide", "at": "seven"},
        {"id": "e3", "do": "say", "who": "guide", "text": "この大きな蜂は、模型です。"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "on": "seven", "size": "knees", "how": "push-in"},
        {"id": "e5", "do": "gesture", "who": "guide", "how": "point", "to": "seven"},
        {"id": "e6", "do": "narrate", "text": "背中の点と数字で、一匹ずつ見分けます。"},
        {"id": "e7", "do": "wait", "long": "long"} ] },
      { "id": "b3", "events": [
        {"id": "e8", "do": "shot", "on": "guide", "size": "knees", "with": "seven"},
        {"id": "e9", "do": "say", "who": "guide", "text": "これは、七番の蜂です。"} ] } ] }] }
```

<!-- 確かめた版 1-98f248 -->
