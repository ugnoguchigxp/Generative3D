# 小さな机に開いた本とオセロの盤

木の小さな机に、図と文章の載った開いた本と、緑の盤に白黒の丸が並ぶオセロの盤が並ぶ。高さ約0.75 m の簡素な絵。

- 使える所: JSON の台本
- 別名: オセロ、オセロの盤、リバーシ、盤と本、本とゲーム、定石の本、勉強机、ゲーム盤、少年の机、othello、reversi、board game、book
- 向く: 少年が本の手をオセロの盤で確かめる場面。本の図と盤を並べて見せる画
- 向かない: 石が打たれて裏返る動き。画面で黒が打つ机は `props/discdesk`
- 置き方: `stages/room`（幅6 m、奥行き5 m、机を無し）で、`floor-middle` に置き、人は `floor-middle-beside`
- 撮り方: 物を狙った胸までと接写を高い位置から撮ると、本の図と盤が読める。引きでは小さい

アンが本とオセロの盤を見る台本。このまま動く。

```json
{ "format": 2, "title": "本とオセロの盤", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"wide": 6, "deep": 5, "high": 2.6, "table": "none"}}},
  "cast": [
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "book", "name": "本とオセロの盤", "prop": "discbook"}],
  "scenes": [
    { "id": "s1", "title": "本を読む", "stage": "heya", "time": "day", "seen": "as-film",
      "begins": {"at": {"ann": "floor-middle-beside", "book": "floor-middle"}, "faces": {"ann": "book"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "ann", "size": "whole", "with": "book"},
          {"id": "e2", "do": "look", "who": "ann", "at": "book"},
          {"id": "e3", "do": "say", "who": "ann", "text": "本にある手を、盤に並べてみよう。"}] },
        { "id": "b2", "events": [
          {"id": "e4", "do": "shot", "on": "book", "size": "chest", "height": "high"},
          {"id": "e5", "do": "wait", "long": "long"}] },
        { "id": "b3", "events": [
          {"id": "e6", "do": "shot", "on": "book", "size": "close", "height": "high"},
          {"id": "e7", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 1-119fb4 -->
