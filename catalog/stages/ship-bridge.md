# 船の舵輪と海図台がある船橋の中

窓の外に海を見る、船を操る部屋の中。舵輪、針のある計器、海図を広げた台、戸口がある。初めは蒸気船の木の部屋で、値 `kind` で白や灰色の今の船の部屋にも変わる。

- 使える所: JSON の台本
- 別名: 船橋、操舵室、ブリッジ、舵輪の部屋、船長室の窓辺、海図室、船の指令室、艦橋、航海中の船内、wheelhouse、ship bridge
- 向く: 船長と航海士が海図台に向かって進路を決める場面。舵を預かる人と指示を出す人のやりとり
- 向かない: 甲板で風に当たる場面は `stages/ship-deck`。船の全景を見せる場面は `stages/ship-outside`（同じ `kind` で船がそろう）。飛行機の操縦室は `stages/cockpit`
- 置き方: 舵は `bridge-helm`、海図台は `bridge-chart` とその隣 `bridge-chart-beside`、海図は `props/tablechart` を海図台に置く
- 人の後ろ: 戸口の向こうに甲板の煙突が見え、窓には海と水平線が出る。舵輪と計器は人の手前に重なる
- 撮り方: 会話は `medium`。書く人の手元を `chart-detail` で撮ると、背中で海図が隠れる。二人の肩越しは、片側が壁の板だけになることがある
- 注意: `across-chart` は幅の広い船橋だけで使える。蒸気船 `steamer`（初め）では検査で落ちる
- 注意: `trawler` には `bridge-chart-beside` の立ち位置が無い

| 値 `kind` | 部屋の中 |
| --- | --- |
| `steamer`、`ocean-steamer`、`cable-steamer` | 茶色い木の壁と真鍮色の計器 |
| `liner`、`tanker` | 奥行きの長い白い壁の部屋。緑の画面の計器 |
| `iwo-jima`、`cruiser`、`trawler` | 灰色の部屋。双眼鏡、または何も映らない画面 |
| `barque`、`carrack`、`ship-of-the-line` | 木の帆船の部屋。壁に綱を留める棒、戦列艦は台に方位盤 |

船長が海図に書き込み、航海士と進路を決める台本。このまま動く。

```json
{ "format": 2, "title": "進路を決める", "seed": 1,
  "cast": [{"id": "cap", "name": "船長", "person": {"seed": 3, "sex": 1, "age": 50, "costume": "work.guard"}},
    {"id": "mate", "name": "航海士", "person": {"seed": 4, "sex": 0, "age": 28, "costume": "today.worker"}}],
  "props": [{"id": "chart", "name": "海図", "prop": "tablechart"},
    {"id": "pencil", "name": "鉛筆", "prop": "pen", "values": {"like": "pencil"}}],
  "scenes": [{ "id": "s1", "title": "進路を決める", "stage": "ship-bridge", "time": "day", "seen": "as-film",
    "begins": {"at": {"cap": "bridge-chart", "mate": "bridge-helm", "chart": "bridge-chart", "pencil": "cap"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "mate", "to": "bridge-chart-beside"}] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "shot": "medium"},
        {"id": "e4", "do": "use", "who": "cap", "what": "pencil", "how": "write", "on": "chart", "grip": "tripod"},
        {"id": "e5", "do": "wait", "long": "long"}] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "shot": "medium"},
        {"id": "e7", "do": "look", "who": "cap", "at": "mate"},
        {"id": "e8", "do": "look", "who": "mate", "at": "cap"},
        {"id": "e9", "do": "say", "who": "cap", "text": "この先は浅い。右へ回ろう。"}] },
      { "id": "b4", "events": [
        {"id": "e10", "do": "shot", "on": "mate", "size": "chest"},
        {"id": "e11", "do": "say", "who": "mate", "text": "はい、右へ回します。"}] } ] }] }
```

<!-- 確かめた版 3-5a8043 -->
