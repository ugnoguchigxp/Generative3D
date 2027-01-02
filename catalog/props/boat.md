# 川や水路を流れる、人の乗っていない小舟

手漕ぎの舟、昔の日本の和船と屋形船、中国の水郷の黒い苫舟、運河の細長い船、帆を畳んだ小さな帆船、今のモーターボートから選ぶ。帆船は値 `rig` で、帆を張った二人乗りの帆船、バイキングの交易船、櫂を出した戦船にもなる。舟だけが流れに乗って進み、わずかに揺れる。板と棒を組んだ簡素な絵柄。

- 使える所: JSON の台本
- 別名: 舟、船、小舟、ボート、手漕ぎボート、小船、和船、屋形船、苫舟、篷船、サンパン、運河の船、帆船、帆掛け舟、ヨット、バイキング船、ヴァイキング、ロングシップ、モーターボート、無人の舟、流れる舟、流れ着く舟、boat、rowboat、sailboat、narrowboat、longship
- 向く: 川や運河で、橋や岸の人の前を舟が下る・上る画。跳ね橋が開くのを待つ帆の舟。無人の舟が川の浅瀬に流れ着く場面（`stages/river-bank`）。陸に置いたままの舟（傾かずに立つ）
- 向かない: 人が乗る・漕ぐ舟や渡し舟（座る舟は `stages/boat-seat`）。池の舟（`stages/lily-pond`、`stages/forest-pond` にある）。海を行く大きな船（`stages/ship-outside`）。いかだや紙の舟（無い）
- 置き方: 手前へ流すなら `upriver`、奥へ流すなら `downriver-outbound`、`stages/river-bank` では `upstream`
- 橋: 開けていない橋や開かない橋の下は、下の表の舟だけが通る（表は舞台の初めの値のとき）
- 時間: 川と橋の舞台は流れ切るのに約29秒、`stages/river-bank` は約6秒。終わるまで話は先へ進まない
- 撮り方: 舟を狙うと、カメラが舟の前を同じ速さで進み、橋の下も一緒にくぐる。全身の大きさなら舟の中まで見え、引くと町並みが広く入る
- 注意: 舟を追って手前へ流すと、終わりに岸壁の切れ目が映る（全身の大きさで約1秒、引きで約4秒）
- 岸から見送る画: 川と橋の舞台の、見る場所 `low-over-the-water` で撮る。約29秒のうち、舟がはっきり映るのは手前へ流すと12〜21秒、奥へ流すと8〜14秒
- 注意: 値 `rig` を初めの `dinghy` から変えた船は、高さ8〜12 m。橋は、跳ね橋を開けたときだけ通れる
- 注意: バイキングの `knarr`・`longship` は、帆や櫂を入れた幅が9〜11 m あり、流せる舞台が無い（検査で落ちる）。陸に置いて見せるだけになる
- 近い物: 帆を張って大きな船の前を横切るヨットは `props/sloop`。つないだゴンドラは、`stages/venice`（値 `layout` を `twin` にする）の運河に小さく映る

| `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `rowing`（初め） | 手こぎの舟 | 手漕ぎボート、ローボート、rowboat | 板を重ねて張った、こぐための小さな舟 |
| `wasen` | 和船 | 渡し舟、川舟、日本の舟 | 細長く底の平らな、日本の木の舟 |
| `sampan` | とま舟 | 苫舟、篷船、サンパン、中国の舟、水郷の舟、sampan | 丸い苫の屋根を掛けた、黒い中国の舟 |
| `yakata` | 屋形船 | 遊び船、宴会の舟、江戸の舟遊び | 屋根と障子と提灯のある日本の舟 |
| `narrowboat` | ナローボート | 運河の舟、細長い船、イギリスの運河の船、narrowboat | 低く長い客室の載った、細い運河の船 |
| `motor` | モーターボート | 快速艇、エンジン付きの舟、motorboat | 風防と船外機のある今の小型艇 |

値 `kind` を `sail` にした帆船は、値 `rig` で姿を選ぶ。

| `rig` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `dinghy`（初め） | 小型ヨット | ヨット、ディンギー、帆の小舟、dinghy | 帆柱が一本の、帆を畳んだ小さな帆船 |
| `gaff` | ガフ帆の小舟 | ヨット、帆船、2人乗りの帆船、sailboat | 斜めの桁で帆を張った2人乗りの舟 |
| `gaff-furled` | 帆を畳んだガフ帆の小舟 | 停泊中のヨット、帆を下ろした帆船 | 帆を畳んで泊まっている2人乗りの舟 |
| `knarr` | バイキングの荷船 | クナール、ヴァイキング船、バイキング船、交易船、knarr | 幅の広い船体に四角い帆を張った北欧の荷船 |
| `longship` | バイキングの軍船 | ロングシップ、ヴァイキング船、バイキング船、戦船、longship | 細長い船体に四角い帆を張り、櫂を出した北欧の軍船 |

| 舞台 | くぐれる舟（値 `kind`） |
| --- | --- |
| `stages/stone-bridge`、`stages/bascule-bridge`、`stages/dutch-canal` | `rowing`、`wasen` |
| `stages/edo-canal`、`stages/water-town` | `rowing`、`wasen`、`sampan`、`narrowboat`、`motor` |

石橋の下を手前へ流れる舟を、カメラが追う台本。このまま動く。

```json
{ "format": 2, "title": "舟が下る", "seed": 1,
  "stages": { "canal": { "name": "水路", "like": "stone-bridge", "values": { "boats": 0 } } },
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 1, "age": 30 } }],
  "props": [{ "id": "ship", "name": "舟", "prop": "boat", "values": { "kind": "rowing", "paint": "blue" } }],
  "scenes": [{ "id": "s1", "title": "水路", "stage": "canal", "time": "day", "seen": "as-film",
    "begins": { "at": { "ann": "right-bank", "ship": "upriver" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "ship", "size": "whole" }, { "id": "e2", "do": "drift", "what": "ship", "along": "towards-us" }] }] }] }
```

- 奥へ流す: `ship` を `downriver-outbound` に置き、`"along": "away-from-us"` にし、`shot` を `low-over-the-water` にする（初めの撮り方では舟を追うので、遠ざかって見えない）
- 速く流す: `drift` の出来事に `"pace": "fast"` を足す（約19秒。`"slow"` は約48秒）
- 町並みを広く入れる: `shot` の `size` を `far` にする
- 岸から見送る: `shot` を `{ "id": "e1", "do": "shot", "shot": "low-over-the-water" }` にする
- 止まっている舟を撮る: `size` を `far` に、`drift` を `"do": "wait", "long": "long"` に替える（2.5秒）

<!-- 確かめた版 2-c3732a -->
