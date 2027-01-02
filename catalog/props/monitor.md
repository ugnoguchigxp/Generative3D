# 机に置くパソコンのモニター（ブラウン管・液晶）

黒い細枠の横長の画面が一本脚の台に立つ。暗い青のデスクトップに白いウィンドウが重なる。古い奥行きのある機種、厚い額縁の機種、薄型の曲面画面にも替えられる。文字は短い線で表した略画。

- 使える所: JSON の台本
- 別名: ディスプレイ、PCモニタ、パソコン画面、コンピューター、液晶ディスプレイ、CRT、ブラウン管、縦置き、湾曲、ゲーム用モニター、外部モニター、monitor、display、screen、computer screen、desktop
- 向く: 管制室の技師が机でデータを見る。グラフを開いた画面や、プログラムを縦長に並べた画面を映す。
- 向かない: 画面とキーボードが一つにつながった携帯型なら `props/laptop`。
- 置き方: 机の上に置き、`faces` で座る人へ向ける。言わなければ見ている人に画面が向く
- 表示: `shows` で絵を選ぶ。窓が重なる画面は `desk`、グラフは `chart`、プログラムは `code`、ゲームは `game`。
- 近い物: 机の手前に置く独立した入力装置は `things/keyboard`。

| 型 `kind` | 画面と外形 |
| --- | --- |
| `tube` | 奥行きのあるブラウン管。対角は最大24インチ。 |
| `early` | 周りの枠が太い初期の液晶。 |
| `slim` | 細い枠の薄型。 |

管制室の台本。このまま動く。

```json
{ "format": 2, "title": "画面のある机", "seed": 1,
  "stages": {"place": {"name": "管制室", "like": "room", "set": {"laid": 2, "things": [
        {"id": "desk", "prop": "table", "values": {"wide": 1.8}, "at": {"in": "middle"}},
        {"id": "screen", "prop": "monitor", "values": {"shows": "chart"}, "at": {"on": "desk"}},
        {"id": "rack", "prop": "serverrack", "values": {"many": 2}, "at": {"in": "back"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "管制室", "stage": "place", "time": "day", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "数値は安定しています。"}]}]}] }
```

<!-- 確かめた版 1-bbfb80 -->
