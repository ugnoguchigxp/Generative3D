# 角杯（宴の席で乾杯して飲む、先の曲がった杯）

茶色の角の太い端に金色の縁と組紐がある。長さ約35 cmで細い先は閉じている。片手で持ち上げ、太いほうを口に付けて傾ける。

- 使える所: JSON の台本
- 別名: 角杯、かくはい、角の杯、つのさかずき、蜜酒の角杯、蜜酒、乾杯、酒器、宴会、祝宴、北欧神話、drinking horn、mead
- 向く: 広間で杯を掲げて乾杯し、続けて飲み干すしぐさをする場面
- 向かない: 液面を見せたり酒を注いだりする場面。注がれる器は `props/mug`
- 置き方: `stages/stone-town` の `centre` に人を置き、最初から持たせる。床に置くと横に寝る
- 撮り方: 乾杯はひざまで、飲むときは横から胸まで寄ると、先まで見えて口に当たる向きが分かる
- 近い物: 細い側を口に当てて吹く角笛は `props/gjallarhorn`

`long` は長さ、`wide` は口径、`curl` は反り。`stuff` は角の色、`metal` は縁と飾りの色を変える。中は空。

角杯で乾杯し、飲む台本。このまま動く。

```json
{ "format": 2, "title": "角杯で乾杯し、飲む", "seed": 1,
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } }],
  "props": [{ "id": "it", "name": "角杯", "prop": "drinking-horn" }],
  "scenes": [{ "id": "s1", "title": "角杯で乾杯し、飲む", "stage": "stone-town", "time": "day", "seen": "as-film", "begins": { "at": { "ann": "centre", "it": "ann" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "ann", "size": "knees" }, { "id": "e2", "do": "use", "how": "toast", "who": "ann", "what": "it" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "ann", "from": "side", "size": "chest" }, { "id": "e4", "do": "use", "who": "ann", "what": "it", "how": "drink" }] }] }] }
```

<!-- 確かめた版 1-4d3e5a -->
