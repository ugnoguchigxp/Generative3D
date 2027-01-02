# 木のまな板（両手で持って運ぶ、穴の付いた板）

角の丸い長方形の板で、短い辺の近くに丸い穴が一つある。約32×20 cm、厚さ約2 cm。木目の無い平塗りの薄茶色。

- 使える所: JSON の台本
- 別名: まな板、俎板、まないた、カッティングボード、木の板、調理道具、台所道具、料理、調理場、厨房、cutting board、chopping board
- 向く: 台所で、人がまな板を両手で持って食卓へ運び、置く場面
- 向かない: まな板の上に食べ物を載せて切る場面（板に物は載せられない。切る動きは `props/knife`）
- 置き方: `stages/kitchen` で、人は `sink` から `dining` へ歩き、板は `table-middle` に置く
- 撮り方: 持って話す人は、ひざまでの寄りにする。胸までの寄りでは、板が映らない
- 撮り方: 置いた板は、板を狙う接写で、形と穴が分かる
- 近い物: 字を書いて見せる大きな板は `props/board`

人がまな板を食卓へ運んで置く台本。このまま動く。

```json
{ "format": 2, "title": "まな板を運ぶ", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "board", "name": "まな板", "prop": "cutting-board"}],
  "scenes": [{ "id": "s1", "title": "まな板を運ぶ", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "sink", "board": "ann"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "whole"}, {"id": "e2", "do": "walk", "who": "ann", "to": "dining"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e4", "do": "say", "who": "ann", "text": "まな板を、持ってきたよ。"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "whole", "with": "board"}, {"id": "e6", "do": "putDown", "who": "ann", "what": "board", "at": "table-middle"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "board", "size": "close"}, {"id": "e8", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-2c2efb -->
