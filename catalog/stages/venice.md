# ベネチアの運河の町並み（広場、市場、路地、橋）

石畳を、煉瓦や漆喰の色とりどりの家が囲む、ベネチアを参考にした架空の町。初めの構成は、井戸と鐘楼の付いた教会がある広場。値 `layout` で、市場の岸道や、階段の橋が架かる運河に変わる。

- 使える所: JSON の台本
- 別名: ヴェネツィア、ベニス、水の都、水路の町、運河沿いの街、イタリアの町、ヨーロッパの港町、市場通り、中世の商人の町、教会前の広場、井戸端、Venice、canal town
- 向く: 旅人や商人が、店先で物を手渡して話す場面。教会の前の広場で、二人が出会って話す場面
- 向かない: ゴンドラに乗って運河を進む場面。立ち位置は4つとも岸の上（手漕ぎ舟の座席は `stages/boat-seat`）
- 置き方: 二人は `venice-pair` と `venice-center` に向き合わせる。値 `layout` を `market` にすると、後ろに果物とガラス器の店と日よけが並ぶ
- 撮り方: 引き（`wide`）と、人を狙った寄りで二人の顔が入る。区画ごとの景色は `venice-view`
- 見おろす: `above` は斜め上から、石畳のまわりの建物まで入る
- 近い物: `stages/water-town` は中国の水郷、`stages/dutch-canal` はオランダの運河と跳ね橋

| `layout` | 正面に見える物 |
| --- | --- |
| `campo`（初め） | 井戸と、教会の正面と鐘楼 |
| `market` | 果物の店とガラス器の店、しま模様の日よけ |
| `calle` | 家の下をくぐる通り抜け |
| `branch`、`twin` | 運河と階段の橋 |
| `court` | 家並みに囲まれた井戸 |
市場の岸道で、アンがベンにりんごを手渡す台本。このまま動く。

```json
{"format": 2, "title": "市場でりんごを手渡す", "seed": 1, "stages": {"market-quay": {"name": "市場の岸道", "like": "venice", "values": {"layout": "market"}}}, 
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}}, {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}], 
  "props": [{"id": "apple", "name": "りんご", "prop": "apple"}], 
  "scenes": [{"id": "s1", "title": "市場でりんごを手渡す", "stage": "market-quay", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "venice-pair", "ben": "venice-center", "apple": "ann"}, "faces": {"ann": "ben", "ben": "ann"}}, "beats": [
    {"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "wide"}, {"id": "e2", "do": "wait", "long": "long"}]},
    {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "with": "ben"}, {"id": "e4", "do": "give", "who": "ann", "what": "apple", "to": "ben"}]},
    {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ben", "size": "chest"}, {"id": "e6", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-8d5e15 -->
