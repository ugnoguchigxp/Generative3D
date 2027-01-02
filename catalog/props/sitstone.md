# 腰をおろせる石（道ばたの、上が平らな低い岩）

上が平らな、角の丸い灰色の低い岩（幅約84 cm、高さ約40 cm）。屋外の道ばたに置き、人が腰かけられる。人は動かせない。簡素な絵柄で、苔や模様は無い。

- 使える所: JSON の台本
- 別名: 休む石、座る石、道端の石、石の椅子、腰かけ石、座れる石、休み石、岩、石、大きな石、道ばたの石、ベンチ代わり、rock seat、sitting stone、boulder、stone seat
- 向く: 旅の人が道ばたの石にすわって休み、道のりを話す場面
- 向かない: 持ち上げる、動かす場面（この石は置くだけ）。二人で並んですわる場面
- 置き方: `stages/sand-road` の `road-middle`。すわる人も同じ立ち位置、相手は `road-middle-across` に立つと石が隠れない
- 撮り方: すわる前後は膝上や全身の寄り。石に顔だけの寄りで寄ると、石が画面からはみ出す
- 注意: 相手を `road-middle-beside` に立たせると、この寄りでは相手の体が石を隠す
- 近い物: 抱えて運ぶ小さな石は `props/fieldstone`

旅の二人が石を見つけ、一人がすわって休む台本。

```json
{ "format": 2, "title": "石で休む", "seed": 1,
  "cast": [{"id": "shimon", "name": "シモン", "person": {"seed": 8102, "sex": 1, "age": 31, "costume": "ancient.traveller", "wear": {"slung": "none"}, "hair": {"hat": "none"}}}, {"id": "yona", "name": "ヨナ", "person": {"seed": 8101, "sex": 1, "age": 31, "costume": "ancient.traveller", "wear": {"slung": "none"}, "hair": {"hat": "none"}}}],
  "props": [{"id": "stone", "name": "腰をおろせる石", "prop": "sitstone"}],
  "scenes": [{"id": "s1", "title": "石で休む", "stage": "sand-road", "time": "day", "seen": "as-film", "begins": {"at": {"shimon": "road-middle", "yona": "road-middle-across", "stone": "road-middle"}, "faces": {"shimon": "yona", "yona": "shimon"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "stone", "size": "knees", "with": "shimon", "from": "side"}, {"id": "e2", "do": "look", "who": "yona", "at": "shimon"}, {"id": "e3", "do": "say", "who": "yona", "text": "石があるよ。少し、休もう。"}, {"id": "e4", "do": "sit", "who": "shimon", "on": "stone"}]},
      {"id": "b2", "events": [{"id": "e5", "do": "shot", "on": "shimon", "size": "knees", "from": "front"}, {"id": "e6", "do": "say", "who": "shimon", "text": "町まで、あと、まる一日だ。"}]},
      {"id": "b3", "events": [{"id": "e7", "do": "shot", "on": "shimon", "size": "whole", "from": "side", "with": "yona"}, {"id": "e8", "do": "look", "who": "yona", "at": "shimon"}, {"id": "e9", "do": "say", "who": "yona", "text": "少し休んだら、行こう。"}]}] }] }
```

- 夕方にする: 場面の `time` を `evening` にする

<!-- 確かめた版 1-865c3e -->
