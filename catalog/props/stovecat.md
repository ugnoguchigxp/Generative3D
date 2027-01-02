# ストーブの上の猫（熱いストーブと猫の置物）

煙突の付いた黒い鉄のストーブと茶色の猫、赤い座面の腰掛けが、敷物に一組で載る。初めの値では、赤く熱いストーブの天板に猫が座る。高さは煙突まで1.67 m。丸い胴の簡素な絵柄。

- 使える所: JSON の台本
- 別名: ストーブと猫、ストーブ、薪ストーブ、だるまストーブ、暖房、猫、ねこ、子猫、動物、熱いストーブ、猫舌、やけど、経験から学ぶ、教訓、たとえ話、stove、cat、wood stove、cat on a hot stove
- 向く: 先生が猫を指して、熱い物に懲りた経験の話をする場面
- 向かない: 猫が歩く、跳ぶなど動きを見せる場面（姿は値で選ぶ置物で、動かない）
- 置き方: `stages/room`（机を無し）の `floor-middle` に置き、人は `floor-middle-beside`
- 撮り方: 人と一緒の全身の寄りで全体が入る。物だけを狙うと、後ろの人が煙突に重なることがある
- 近い物: 腰掛けだけが要るときは `props/stool`

| 値 `does` | 姿 |
| --- | --- |
| `sits` | 赤いストーブの上に座る |
| `leaps` | 毛を逆立てて、ストーブの上に跳び上がる。天板から湯気の線が立つ |
| `shuns` | 冷えた灰色の天板のストーブを離れ、腰掛けに座る |
| `rests` | 冷えたストーブの上で丸くなって寝る |

先生がストーブと猫を前に話す台本。このまま動く。

```json
{ "format": 2, "title": "熱いストーブと猫", "seed": 1,
  "stages": {"r": {"name": "教室", "like": "room", "values": {"table": "none"}}},
  "cast": [{"id": "ann", "name": "先生", "person": {"seed": 1, "sex": 0, "age": 45, "costume": "gaslight.lady"}}],
  "props": [{"id": "cat", "name": "猫", "prop": "stovecat"}],
  "scenes": [{ "id": "s1", "title": "熱いストーブと猫", "stage": "r", "time": "day", "seen": "as-film", "begins": {"at": {"cat": "floor-middle", "ann": "floor-middle-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "cat", "with": "ann", "size": "whole"}, {"id": "e2", "do": "look", "who": "ann", "at": "cat"}, {"id": "e3", "do": "say", "who": "ann", "text": "猫は、温かい所が好きです。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "cat", "size": "whole"}, {"id": "e5", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ann", "with": "cat", "size": "knees"}, {"id": "e7", "do": "say", "who": "ann", "text": "熱いと知るまでは、ですが。"}]}] }] }
```

- 跳び上がる姿にする: `cat` の `values` を `{ "does": "leaps" }` にする

<!-- 確かめた版 1-f06258 -->
