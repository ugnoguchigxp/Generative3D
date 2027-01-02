# 白い木の跳ね橋があるオランダの運河（煉瓦の町）

赤煉瓦の家の間を運河が流れ、白い門と天秤の腕で床を引き上げる木の跳ね橋が架かる。煉瓦敷きの岸に街灯、車止め、ベンチがあり、左岸のレバーで橋を開ける。昔のオランダの町を思わせる作り物。

- 使える所: JSON の台本
- 別名: オランダの町、アムステルダム風、ゴッホの跳ね橋、はね橋、跳ね上げ橋、開閉橋、可動橋、煉瓦の町並み、帆船の水路、運河の橋番、Dutch drawbridge、Netherlands canal
- 向く: 橋番がレバーで橋を開け、帆の舟を通してから閉じる場面。橋が下りるのを岸で待つ場面
- 向かない: 車や大きな船が渡る橋の場面（人が歩いて渡る大きさの橋。大きな橋の舞台は無い）
- 置き方: 開け閉めする人はレバーのある `left-bank-beside`。帆の舟は `upriver` に置いて手前へ流す
- 撮り方: `wide` で橋が上がる動きと舟が入る。岸の人は小さく写る
- 時間: 橋は7秒で上がり、7秒で下りる。帆の舟が流れ切るまでは約30秒で、終わるまで次へ進まない
- 注意: 帆の舟は、橋を開けないと通れない
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする。`winter` で葉が落ちる
- 近い物: いまの町の鋼の跳ね橋は `stages/bascule-bridge`、開かない石橋は `stages/stone-bridge`

橋番が橋を開け、帆の舟を通して閉じる台本。このまま動く。

```json
{ "format": 2, "title": "跳ね橋を開ける", "seed": 1,
  "cast": [
    {"id": "jan", "name": "ヤン", "person": {"seed": 2, "sex": 1, "age": 35, "costume": "gaslight.gentleman"}}],
  "props": [
    {"id": "ship", "name": "舟", "prop": "boat", "values": {"kind": "sail"}}],
  "scenes": [{ "id": "s1", "title": "跳ね橋を開ける", "stage": "dutch-canal", "time": "day", "seen": "as-film",
    "begins": {"at": {"jan": "left-bank-beside", "ship": "upriver"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "use", "who": "jan", "what": "drawbridge", "how": "open"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "shot": "low-over-the-water"},
        {"id": "e4", "do": "drift", "what": "ship", "along": "towards-us"} ] },
      { "id": "b3", "events": [
        {"id": "e5", "do": "shot", "shot": "wide"},
        {"id": "e6", "do": "use", "who": "jan", "what": "drawbridge", "how": "close"} ] } ] }] }
```

<!-- 確かめた版 2-1fb14a -->
