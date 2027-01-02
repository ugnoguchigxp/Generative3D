# 一枚レンズの顕微鏡の拡大模型（台に立てた真鍮の板とレンズ）

真鍮色の縦長の板の上の方に青いレンズが一つあり、手前に先のとがった針と、ねじの付いた小さな台がある。茶色の丸い台に立つ。
高さ約54 cmの大きな模型で、手に持つ道具ではない。17世紀オランダのレーウェンフックの顕微鏡の話に使う図で、動かず、面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 顕微鏡、単レンズ顕微鏡、一枚レンズ、レンズ、拡大鏡、顕微鏡の模型、展示模型、真鍮の顕微鏡、レーウェンフック、観察器具、実験器具、科学、microscope、single-lens microscope、Leeuwenhoek
- 向く: 昔の学者が机の上の模型を示して、レンズ一枚の顕微鏡の作りを説明する場面
- 向かない: 手に持ってのぞく場面（台に置くだけの模型）。手持ちは `props/handlens`
- 置き方: `stages/room` の机の置き場 `table-middle`、人は `behind-table`。床の `floor-middle` にも置ける
- 撮り方: 物を狙う目の高さの胸までの寄りで、レンズ、針、台がそろって映り、後ろに立つ人の顔は切れる
- 近い物: 接眼部をのぞく長い顕微鏡は `props/councilscope`

レーウェンフックが机の顕微鏡の模型を説明する台本。

```json
{ "format": 2, "title": "顕微鏡の模型", "seed": 1,
  "stages": {"study": {"name": "書斎", "like": "room", "values": {"table": "wood", "windows": 1, "sun": "left", "window": "casement", "wallStuff": "cream-wall"}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 54, "origin": {"white": 1}, "hair": {"kind": "bigCurls", "hat": "none"}, "look": {"skin": 0.12, "warmth": 0.1, "hair": "brown", "beard": "none"}, "wear": {"necklace": "cravat", "top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "topColour": "#e6e0d0", "overColour": "#8f6237", "bottomColour": "#5b4a38", "slung": "none"}}}],
  "props": [{"id": "it", "name": "顕微鏡の模型", "prop": "pinlens"}],
  "scenes": [{ "id": "s1", "title": "書斎", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"antoni": "behind-table", "it": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "antoni", "with": "it", "size": "knees"}, {"id": "e2", "do": "say", "who": "antoni", "text": "これが、わたしの顕微鏡を大きくした模型です。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "chest", "height": "eye"}, {"id": "e4", "do": "narrate", "text": "小さな穴に、レンズが一枚だけ入っています。"}, {"id": "e5", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "it", "size": "close", "height": "eye"}, {"id": "e7", "do": "wait", "long": "long"}]},
      {"id": "b4", "events": [{"id": "e8", "do": "shot", "on": "antoni", "with": "it", "from": "front", "size": "knees"}, {"id": "e9", "do": "say", "who": "antoni", "text": "どうぞ、よく見てください。"}]} ] }] }
```

<!-- 確かめた版 1-a3d74e -->
