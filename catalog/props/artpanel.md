# 制作途中の板絵と壁画（木の画架・原寸下絵・転写・着彩）

アーチ越しに丘の聖堂と糸杉を見渡す架空の風景。木の三脚の絵と木組みの足場がある壁画で同じ構図を使う。輪郭と色面を簡略化した絵柄。

- 使える所: JSON の台本
- 別名: カルトン、絵画、画布、画板、石膏地、ジェッソ、イーゼル、フレスコ画、下描き、下塗り、スポルヴェロ、easel、fresco、cartoon、pouncing、underpainting
- 向く: 画家が画架に立てた完成画の横に立つ場面、木炭粉で転写した下絵の点を見せる場面、足場の奥に制作途中の壁画が見える場面
- 向かない: 演者が筆を動かすたびに絵が増える場面。机で筆を動かすなら `props/paintbrush`
- 置き方: `stages/room` の机を無しにし、板絵は `floor-middle`、人は `floor-middle-beside`。壁画は幅約2.8 m、高さ約3.1 m
- 撮り方: 板絵は膝までの寄りでほぼ全体が入る。接写は下の枠だけになる。壁画は足場の柱が手前に来る
- 注意: 制作段階は場面ごとに選ぶ。足場は飾りで、演者は上に立てない

| 値 `support` | 姿 |
| --- | --- |
| `easel` | 三脚の画架に木枠の板絵 |
| `fresco` | 漆喰の壁の前に木の足場 |

| 値 `phase` | 姿 |
| --- | --- |
| `ground` | 白い下地 |
| `cartoon` | 四隅を留めた原寸下絵（カルトン）。輪郭の穴を濃い点で表す |
| `transfer` | 木炭粉で転写した点が残る |
| `drawing` | 輪郭を線でつないだ下絵 |
| `underpaint` | 空、太陽、山と丘を着彩したところ |
| `painted` | 糸杉、赤い屋根と白い道が入った完成画 |

画家と画架を映してから板絵に寄る台本。このまま動く。

```json
{ "format": 2, "title": "画架の風景画", "seed": 1,
  "stages": {"room1": {"name": "工房", "like": "room", "values": {"style": "western", "table": "none", "wide": 9, "deep": 8, "high": 3.6}}},
  "cast": [{"id": "painter", "name": "画家", "person": {"seed": 5, "sex": 1, "age": 33, "costume": "renaissance.workshop"}}],
  "props": [{"id": "it", "name": "画架の風景画", "prop": "artpanel", "values": {"phase": "painted"}}],
  "scenes": [{ "id": "s1", "title": "画架の風景画", "stage": "room1", "time": "day", "seen": "as-film",
    "begins": {"at": {"painter": "floor-middle-beside", "it": "floor-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole", "with": "painter"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "knees", "from": "front"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-93eae5 -->
