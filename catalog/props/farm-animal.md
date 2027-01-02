# 牛・豚・ヘビの置物のような動物（立つ牛、豚、寝そべるヘビ）

模型のように動かない動物を一頭置く。値 `kind` で選び、初めは白黒のまだらの牛。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 動物、家畜、牧場、農場、牛、うし、乳牛、豚、ぶた、ブタ、蛇、ヘビ、へび、cow、pig、snake
- 向く: 畑や牧場の道に牛がいる画を背景に、そばの人が話す場面
- 向かない: 歩く、食べる、首を回す、鳴く、人が引く場面。置くだけ
- 向かない: 歩く馬は `props/horse`。斬り落とせる大蛇は `props/serpent`、`props/tail`
- 置き方: `stages/farmland` の `on-the-path` に置き、人は `on-the-path-left`
- 撮り方: 動物だけは全身の寄り。人と並べるなら引き

| `kind` | 姿 |
| --- | --- |
| `cow`（初め） | 牛（乳牛）。角のある白黒のまだら。高さ約1.6 m |
| `pig` | 豚（ぶた）。薄桃色で長さ約1.5 m |
| `snake` | ヘビ（へび）。うろこ模様の茶色の体を、S字に曲げて地面に伸ばす。長さ約1.3 m |

畑の道に牛がいて、そばの人が話す台本。このまま動く。

```json
{ "format": 2, "title": "畑の道の牛", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "it", "name": "牛", "prop": "farm-animal"}],
  "scenes": [{ "id": "s1", "title": "畑の道の牛", "stage": "farmland", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "on-the-path-left", "it": "on-the-path"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "far", "with": "it"}, {"id": "e4", "do": "say", "who": "ann", "text": "大きな牛ですね。"}]} ] }] }
```

<!-- 確かめた版 1-6c9384 -->
