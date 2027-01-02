# カビの拡大図と、白いカビの付いた赤い本

左に、丸の中へ先が玉になった茎を何本も描いた白っぽい図があり、右に、金の枠線の赤い本がある。本の表紙には白い粒のかたまりが付いている。
幅約59 cmで、二つとも閉じた本のような厚みがある。元はロバート・フックが1665年の本に載せた、赤い本の表紙のカビの観察。動かない簡素な絵柄。

- 使える所: JSON の台本
- 別名: カビ、かび、黴、青カビ、菌、胞子、カビの絵、赤い本、観察図、図版、スケッチ、ロバート・フック、ミクログラフィア、mould、mold、Micrographia
- 向く: 昔の学者が机の本の白い点を指し、大きく見ると何があるかを語る場面。上から寄って図と本を見比べさせる画
- 向かない: ページをめくる、本を手に取る場面（置くだけ）。両手で持つ古い本は `props/oldvolume`
- 置き方: `stages/room` の机の置き場 `table-middle`、人は `behind-table`。床の `floor-middle` にも置ける
- 撮り方: 上からの胸までの寄りで図と本がほぼ入る。上からの接写は端が切れる

レーウェンフックが机の本の白い点と、カビの図を見せる台本。

```json
{ "format": 2, "title": "カビの図と赤い本", "seed": 1,
  "stages": {"study": {"name": "書斎", "like": "room", "values": {"table": "wood", "windows": 1, "sun": "left", "window": "casement", "wallStuff": "cream-wall"}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 54, "origin": {"white": 1}, "hair": {"kind": "bigCurls", "hat": "none"}, "look": {"skin": 0.12, "warmth": 0.1, "hair": "brown", "beard": "none"}, "wear": {"necklace": "cravat", "top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "topColour": "#e6e0d0", "overColour": "#8f6237", "bottomColour": "#5b4a38", "slung": "none"}}}],
  "props": [{"id": "it", "name": "カビの図と赤い本", "prop": "mouldbook"}],
  "scenes": [{ "id": "s1", "title": "書斎", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"antoni": "behind-table", "it": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "antoni", "with": "it", "size": "knees"}, {"id": "e2", "do": "narrate", "text": "赤い本の表紙に、白い点があります。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "chest", "height": "above"}, {"id": "e4", "do": "narrate", "text": "その白い点を大きく見ると、こんな形です。"}, {"id": "e5", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "it", "size": "close", "height": "above"}, {"id": "e7", "do": "wait", "long": "long"}]},
      {"id": "b4", "events": [{"id": "e8", "do": "shot", "on": "antoni", "with": "it", "from": "front", "size": "knees"}, {"id": "e9", "do": "say", "who": "antoni", "text": "どうぞ、よく見てください。"}]} ] }] }
```

<!-- 確かめた版 1-73ad33 -->
