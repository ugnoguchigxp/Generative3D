# 日本の城の門と橋（江戸城・姫路城・大阪城などの登城路）

堀に架かる木の橋の先に瓦屋根の城門があり、白い塀と石垣、櫓が並ぶ。初めの値では左奥に天守がそびえる。実在の城を手がかりに簡略にした作り物で、色は明るく平たい。

- 使える所: JSON の台本
- 別名: 城、お城、日本の城、城門、大手門、城の橋、堀、侍の城、戦国時代の城、石垣、天守、江戸城、姫路城、大阪城、安土城、熊本城、小田原城、岐阜城、Japanese castle
- 向く: 使者や旅人が門番（番人）に用を告げ、開門して城内へ入る場面。戦国や江戸の武士が城の堀を背に話す場面
- 向かない: 座敷で殿様と会う場面（`stages/room` の `style` を `japanese`）。城全体を空から見る画（`above` は橋の上だけ）
- 置き方: 二人は `castle-host`・`castle-guest`、番人は `castle-watch`、入って行く先は `castle-inner`
- 人の後ろ: 二人の会話を肩越しに撮ると堀と長い白壁、`wide` の向きでは城門
- 撮り方: 天守まで仰ぐなら `castle-up`。`wide` では天守の上が切れる
- 時間: `place` が `gate` のとき扉は閉じて始まり、番人が取っ手を引くと約3秒で内へ開く

| 値 `place` | 目の前にある物 |
| --- | --- |
| `approach` | 堀の木橋と開いた城門（初めの値） |
| `gate` | 閉じた大扉と、開けるための取っ手 |
| `court` | 石垣の上の門へ上る石段と植え込み |
| `stairs` | 間近の長い石段と、上の門 |
| `summit` | 御殿と櫓のある曲輪の道 |

| 値 `style` | 初めの場所から見える姿 |
| --- | --- |
| `edo`、`late-edo` | 木橋と低い門。高い天守があるのは `edo` |
| `himeji`、`kumamoto`、`hirajiro` | 二階のある櫓門。白壁、黒い板壁、白壁 |
| `osaka`、`azuchi` | 長い橋と白い天守や櫓、門の上へ続く長い石段 |
| `odawara`、`gifu` | 土塁と木の物見櫓、岩山と木の柵の門 |
使者が名乗り、番人が門を開けて通す台本。このまま動く。

```json
{"format": 2, "title": "城の門", "seed": 1, "stages": {"gate": {"name": "城門", "like": "japanese-castle", "values": {"place": "gate"}}}, "cast": [{"id": "guard", "name": "番人", "person": {"seed": 2, "sex": 1, "age": 35, "costume": "oldJapan.samurai"}}, {"id": "visitor", "name": "使者", "person": {"seed": 1, "sex": 0, "age": 25, "costume": "oldJapan.princess"}}], "props": [], "scenes": [{"id": "s1", "title": "城の門", "stage": "gate", "time": "day", "seen": "as-film", "begins": {"at": {"guard": "castle-watch", "visitor": "castle-guest"}}, "beats": [{"id": "b1", "events": [{"do": "shot", "on": "visitor", "with": "guard", "how": "over-shoulder", "id": "e1"}, {"id": "e2", "do": "say", "who": "visitor", "text": "殿への使いで参りました。"}]}, {"id": "b2", "events": [{"id": "e3", "do": "shot", "shot": "wide"}, {"id": "e4", "do": "use", "who": "guard", "what": "castle-gate", "how": "open"}]}, {"id": "b3", "events": [{"id": "e5", "do": "shot", "shot": "wide"}, {"id": "e6", "do": "walk", "who": "visitor", "to": "castle-inner"}]}, {"id": "b4", "events": [{"do": "shot", "shot": "castle-beyond", "id": "e7"}, {"id": "e8", "do": "wait", "long": "long"}]}]}]}
```

- 姫路城にする: `values` に `"style": "himeji"` を足す

<!-- 確かめた版 1-466ae4 -->
