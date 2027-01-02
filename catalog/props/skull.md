# どくろ（片目に巻いた手紙が刺さった頭の骨）

白っぽい頭の骨で、下あごと歯があり、片方の目の穴から巻いた紙が突き出る。高さ約21 cm。簡素な絵柄。
元は『ヴェニスの商人』の三つの箱の話で、金の箱の中身として作った小道具。

- 使える所: JSON の台本
- 別名: ドクロ、髑髏、しゃれこうべ、頭蓋骨、骸骨、骨、死の象徴、金の箱の中身、ヴェニスの商人、ベニスの商人、skull、skeleton、death's head
- 向く: 箱を選んだ人が、出てきたどくろを手に持ち、机に置いて手紙に気づく場面
- 向かない: あごを動かしてしゃべる骸骨の場面（動かない）
- 置き方: 初めから人に持たせる。机のある `stages/room` で `behind-table` から置くと、机の上で顔を見せる
- 撮り方: 持つ人を狙った膝までの寄り。机の上では、どくろを狙った接写
- 注意: 持つ人を狙った胸までの寄りでは、どくろが画面の下に切れる
- 近い物: 石の台に載った飾り箱は `props/casket`

若者がどくろを持って机に置き、手紙に気づく。このまま動く。

```json
{ "format": 2, "title": "金の箱の中身", "seed": 1,
  "stages": {"study": {"name": "書斎", "like": "room", "values": {"style": "middle-eastern", "floorStuff": "clay-pavers", "lamp": "candles", "switch": "none", "windows": 2, "table": "wood", "sun": "left", "wide": 7.4, "deep": 6, "high": 3.2}}},
  "cast": [{"id": "man", "name": "若者", "person": {"seed": 31, "sex": 1, "age": 28, "costume": "medieval.merchant"}}],
  "props": [{"id": "skull", "name": "どくろ", "prop": "skull"}],
  "scenes": [{ "id": "s1", "title": "金の箱の中身", "stage": "study", "time": "evening", "seen": "as-film", "begins": {"at": {"man": "floor-middle", "skull": "man"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "man", "size": "knees"}, {"id": "e2", "do": "say", "who": "man", "text": "金の箱に入っていたのは、どくろだった。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "man", "size": "whole"}, {"id": "e4", "do": "walk", "who": "man", "to": "behind-table"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "man", "size": "knees"}, {"id": "e6", "do": "putDown", "who": "man", "what": "skull"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "skull", "size": "close"}, {"id": "e8", "do": "wait", "long": "long"}]},
      {"id": "b5", "events": [{"id": "e9", "do": "shot", "on": "man", "size": "knees"}, {"id": "e10", "do": "say", "who": "man", "text": "目に、巻いた手紙が刺さっている。"}]} ] }] }
```

<!-- 確かめた版 1-720e40 -->
