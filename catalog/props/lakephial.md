# 湖の水を入れた小びん（コルク栓のガラスびん）

青みがかった透明な首と木色の栓の、小さな円筒のガラスびん。中に白っぽい緑の水があり、濃い緑の粒がいくつか浮く。
高さ約16 cm。17世紀オランダのレーウェンフックが湖の水をくんで持ち帰った話のための、簡素な絵柄の作り物。

- 使える所: JSON の台本
- 別名: 小びん、ガラスびん、びん、瓶、コルク栓のびん、水のサンプル、採水びん、水質調査、採取、標本、研究、試料、湖水、にごった水、phial、vial、bottle、water sample、jar of pond water
- 向く: くんできた湖の水を机に置いて眺める場面、机の向こうの学者がびんの中身を考える場面
- 向かない: 水をくむ手を映す場面は `props/lakedip`。水の中の生き物を大きく見せる場面は `props/lakeview`
- 置き方: `stages/room` の机は、値 table を four にして `table-middle` に置き、人は `behind-table`。びんを主役にするなら接写
- 撮り方: 机の上の接写でびんと中の緑の水が大きく映る。人とびんを一緒に映すのは、向き `front` の膝までの寄り
- 近い物: 丸いフラスコに茶色の酢が入った物は `props/vinegarphial`、棚に並んだ塩水のびんは `props/saltbottles`

学者が机の上のびんを眺める台本。このまま動く。

```json
{ "format": 2, "title": "湖の水のびんを眺める", "seed": 1,
  "stages": {"study": {"like": "room", "name": "部屋", "values": {"style": "western", "window": "casement", "windows": 1, "table": "four", "wide": 7, "deep": 7, "high": 3, "floorStuff": "oak-floor", "wallStuff": "cream-wall", "switch": "none"}}},
  "cast": [{"id": "sc", "name": "学者", "person": {"seed": 1632, "sex": 1, "age": 50, "portrait": true, "origin": {"white": 1}, "hair": {"kind": "mediumWaves", "hat": "none"}, "look": {"hair": "brown", "beard": "none"}, "wear": {"top": "shirtVest", "over": "surcoat", "overColour": "#8f6237", "bottom": "breeches", "bottomColour": "#4f4538", "shoes": "loafers", "tights": "white", "necklace": "cravat", "slung": "none", "glasses": "none", "watch": "none", "belt": "none", "shoulders": "none"}}}],
  "props": [{"id": "phial", "name": "びん", "prop": "lakephial"}],
  "scenes": [{ "id": "s1", "title": "湖の水のびん", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"sc": "behind-table", "phial": "table-middle"}, "faces": {"sc": "phial"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "phial", "size": "close"}, {"id": "e2", "do": "narrate", "text": "湖の水が、白くにごっている。"}] },
      { "id": "b3", "events": [{"id": "k", "do": "shot", "on": "sc", "size": "knees", "with": "phial", "from": "front"}, {"id": "e6", "do": "say", "who": "sc", "text": "この中に、何がいるのだろう。"}] }] }] }
```

<!-- 確かめた版 3-b2cc55 -->
