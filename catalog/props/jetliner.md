# 四つのエンジンの大型旅客機（滑走路に載った模型）

二階席のふくらみがあるジャンボジェット機で、下に滑走路の一部と、赤と白の吹き流しが付く。初めの値は白い胴に青い帯、青い尾翼に橙色の丸、車輪を出して浮いた姿。寸法の元は Boeing 747-400 で、この模型の長さは約5 m。

- 使える所: JSON の台本
- 別名: 旅客機、飛行機、ジャンボジェット、ジャンボ機、ジェット機、大型機、航空機、乗り物、空港、滑走路、着陸、離陸、二階建て飛行機、Boeing 747、jumbo jet、airliner、airplane、aircraft
- 向く: 屋外で、人が大きな旅客機を前に、その形を説明する場面
- 向かない: 飛んで行く、降りて来るなど動きを見せる場面（動かない）。空を飛ぶ画は `props/airliner`
- 置き方: `stages/stone-town` の `centre` に置き、人は `left`
- 撮り方: 全身の寄りで物を狙うと翼まで入る。人も一緒に入れると機首が画面の外に切れる

| 値 `does` | 姿 |
| --- | --- |
| `flies` | 機首を上げ、車輪を出して滑走路から浮いている |
| `lands` | 車輪を滑走路に着け、車輪の所に白い煙が出る |

値 `livery` `paintline` `climb` `hue` `darkness` `piping` `fin` `engines` は塗り分けと色を変える。

広場の旅客機を人が指して話す台本。このまま動く。

```json
{ "format": 2, "title": "旅客機の模型を見せる", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "plane", "name": "旅客機", "prop": "jetliner"}],
  "scenes": [{ "id": "s1", "title": "旅客機の模型を見せる", "stage": "stone-town", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "left", "plane": "centre"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "plane", "size": "whole"}, {"id": "e2", "do": "look", "who": "ann", "at": "plane"}, {"id": "e3", "do": "say", "who": "ann", "text": "四つのエンジンの、大きな旅客機です。"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "plane", "with": "ann", "size": "whole"}, {"id": "e5", "do": "gesture", "who": "ann", "how": "point", "to": "plane"}, {"id": "e6", "do": "wait", "long": "long"}]}] }] }
```

- 滑走路に降りた姿にする: `plane` の `values` を `{ "does": "lands" }` にする

<!-- 確かめた版 2-a69149 -->
