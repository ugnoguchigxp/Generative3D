# 鋼の跳ね橋がある、街なかの水路

今の港町のオフィス街を流れる水路に、真ん中から両岸へ跳ね上がる鋼の橋が架かる。左岸の人がレバーを倒すと開き、背の高い舟が通れる。両岸に事務所のビル、右岸にだけ並木がある。

- 使える所: JSON の台本
- 別名: 跳ね上げ橋、はね橋、開く橋、開閉橋、可動橋、跳開橋、鉄橋、帆船が通る橋、ビル街、現代の町、drawbridge
- 向く: 川や運河の水辺で、船を通すために道が途切れる場面。橋が下りるのを待つ人、両岸に分かれた二人、ゆっくり進む舟を見送る人
- 向かない: タワーブリッジや勝鬨橋のように、車や大きな船が通る橋。ここは人が歩いて渡る大きさで、水路の幅は7 m。大きな跳ね橋の舞台は無い。海の見える港町は `stages/seaside-town`
- 置き方: 開け閉めする人は `left-bank-beside`、向こう岸で待つ人は `right-bank`。ほかの立ち位置と見る場所は[型 `river`](../../docs/grounds.md)にある
- 舟: `sail`（帆を畳んだ、帆柱の高い舟）なら、開ける理由がひと目で分かる。手漕ぎの `rowing`（`kind` を省いたとき）と `wasen` は、閉じた橋の下も通れる。ほかの舟は、開けないと検査で落ちる
- 注意: バイキングの `knarr`・`longship` は水路より幅が広く、橋を開けても通れない
- 時間: 開くのも閉じるのも約10秒、舟が流れ切るのは約29秒。終わるまで話は先へ進まないので、その間の台詞は一緒に始める
- 注意: 橋の上に人や物があると開かない。閉じ切るまで渡れない
- 注意: 手前の左岸に、飾りのモーターボートが1隻つないである。舞台の値 `boats` を 0 にすると消える
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする。`winter` で葉が落ちる
- 近い物: 昔のオランダの町で、白い木の床を引き上げる橋は `stages/dutch-canal`。開かない石橋は `stages/stone-bridge`

橋を開け、舟を手前へ通し、閉じるまでの台本。このまま動く。

```json
{ "format": 2, "title": "橋が開く", "seed": 1,
  "stages": { "canal": { "name": "水路", "like": "bascule-bridge" } },
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } }],
  "props": [{ "id": "ship", "name": "舟", "prop": "boat", "values": { "kind": "sail" } }],
  "scenes": [{ "id": "s1", "title": "水路", "stage": "canal", "time": "day",
    "begins": { "at": { "ann": "left-bank-beside", "ship": "upriver" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "use", "who": "ann", "what": "drawbridge", "how": "open" }] },
      { "id": "b2", "events": [{ "id": "e2", "do": "drift", "what": "ship", "along": "towards-us" }] },
      { "id": "b3", "events": [{ "id": "e3", "do": "use", "who": "ann", "what": "drawbridge", "how": "close" }] }] }] }
```

- 舟を奥へ流す: `begins` で `ship` を `downriver-outbound` に置き、`"along": "away-from-us"` にする
- 舟を速く流す: `drift` の出来事に `"pace": "fast"` を足す（約19秒）
- 開いた所から始める: `begins` に `"are": { "drawbridge": "open" }` を足し、最初の拍を消す

<!-- 確かめた版 2-94ad48 -->
