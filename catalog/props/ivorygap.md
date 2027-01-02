# 口の中の拡大模型（奥歯の間の白い汚れ）

桃色の歯ぐきに奥歯が四本並び、後ろに暗い赤の壁がある。真ん中の二本の間に、白っぽいかたまりがはさまっている。
幅2.4 m、高さ1.1 mの大きな模型で、動かない。レーウェンフックが1683年の手紙で、歯の間の白いものを調べた話の図。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 歯、奥歯、歯ぐき、口の中、歯の間、歯の汚れ、歯垢、プラーク、食べかす、虫歯、歯磨き、歯医者、口の模型、拡大模型、teeth、molar、plaque、mouth
- 向く: 大きな模型の前で人が口の中の話を始め、歯の間の白いものに寄って見せる場面
- 向かない: 歯を抜く、手に持って見せる場面（置くだけ）。ぬけた歯の皿は `props/toothdish`
- 置き方: `stages/room`（机を無し、幅12、奥行き10、高さ4）の `floor-middle`。話す人は `behind-table`
- 撮り方: 物を狙う接写で歯と白いかたまりが画面を占め、壁と歯ぐきは画面の外まで続く
- 注意: 壁の側から撮ると歯が隠れる。広場では向き `front` の全身の寄りがこちら側になる
- 注意: 人を `floor-middle-beside` に立たせると、体が後ろの壁にめり込むので、検査が断る

レーウェンフックが口の中の模型を見せる台本。

```json
{ "format": 2, "title": "歯の間の白いもの", "seed": 1,
  "stages": {"wide": {"name": "広い部屋", "like": "room", "values": {"table": "none", "windows": 1, "wide": 12, "deep": 10, "high": 4}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 54, "origin": {"white": 1}, "hair": {"kind": "bigCurls", "hat": "none"}, "look": {"skin": 0.12, "warmth": 0.1, "hair": "brown", "beard": "none"}, "wear": {"necklace": "cravat", "top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "topColour": "#e6e0d0", "overColour": "#8f6237", "bottomColour": "#5b4a38", "slung": "none"}}}],
  "props": [{"id": "teeth", "name": "奥歯の模型", "prop": "ivorygap"}],
  "scenes": [{ "id": "s1", "title": "広い部屋", "stage": "wide", "time": "day", "seen": "as-film", "begins": {"at": {"teeth": "floor-middle", "antoni": "behind-table"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "antoni", "with": "teeth", "from": "front", "size": "whole"}, {"id": "e2", "do": "say", "who": "antoni", "text": "これは、口の中を大きくした模型です。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "teeth", "size": "close"}, {"id": "e4", "do": "narrate", "text": "歯の間に、白いものがあります。"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "antoni", "from": "front", "size": "chest"}, {"id": "e6", "do": "say", "who": "antoni", "text": "よく見てください。"}]} ] }] }
```

<!-- 確かめた版 4-0a80d4 -->
