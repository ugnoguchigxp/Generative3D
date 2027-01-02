# 片手で握って構える丸い盾（下がとがった盾にもなる）

板の表に十字の帯と中央の丸い金具を打ち、縁を金属で巻いた盾。裏の横棒を片手で握って持つ。
直径は約54 cmで、立った人の胸から腰にかかる大きさ。面の平らな簡素な絵柄で、特定の国や時代の盾の写しではない。

- 使える所: JSON の台本
- 別名: 盾、楯、たて、丸盾、手持ちの盾、防具、武具、戦道具、兵士の盾、騎士の盾、スパルタの盾、青い盾、shield、buckler
- 向く: 兵士や番兵が盾を前に構えて相手を通さない場面、古代の兵士の身じたくを全身で見せる場面
- 向かない: 剣や矢を盾で受けて弾く場面（受ける動きは無い。剣で受けるなら `props/blade`）、背に負ったり腕に着けたりして歩く姿
- 置き方: `stages/plain-road` の `road-middle` に持つ人、`road-middle-beside` に相手。初めから持たせるには、盾の始まる所を持つ人にする
- 置いた姿: 床では表を下にして伏せ、裏の握りが上を向く。表の帯と金具は床に置いたままでは見えない
- 撮り方: 構えは全身の寄りで横から腕と盾の位置が分かる。持つ人を狙った胸までの寄りは、顔の下に盾の表が大きく入る
- 時間: 構えるのはその拍の声が終わるまで。終わると腰を伸ばし、盾の表が横を向く
- 近い物: `props/shieldturn` は、盾の列が逃げて向き直る様子を見せる図の盤で、手に持てない

| 値 `shape` | 姿 |
| --- | --- |
| `round` | 丸盾。直径は約54 cm |
| `pointed` | 下がとがった縦長の盾。約67 cm |

色だけの値: `stuff` は `oak` が薄い茶、`walnut` が濃い茶、`tan` が赤茶、`paint-blue` が青、`steel` が灰色。`metal` は `brass` が黄土色。

兵士が青い盾を構え、仲間が声をかける台本。

```json
{ "format": 2, "title": "盾を構える", "seed": 1,
  "stages": {"here": {"name": "平野の道", "like": "plain-road", "values": {"walk": "straight"}}},
  "cast": [{"id": "theon", "name": "テオン", "person": {"seed": 612, "sex": 1, "age": 28, "costume": "ancient.soldier"}},
    {"id": "niko", "name": "ニコ", "person": {"seed": 2566, "sex": 1, "age": 38, "costume": "ancient.soldier"}}],
  "props": [{"id": "shield", "name": "青い盾", "prop": "shield", "values": {"stuff": "paint-blue", "metal": "brass"}}],
  "scenes": [{ "id": "s1", "title": "盾を構える", "stage": "here", "time": "day", "seen": "as-film",
    "begins": {"at": {"theon": "road-middle", "niko": "road-middle-beside", "shield": "theon"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "theon", "size": "whole", "with": "niko"}, {"id": "e2", "do": "use", "who": "theon", "what": "shield", "how": "guard"}, {"id": "e3", "do": "say", "who": "niko", "text": "盾を上げろ。そこから動くな。"}] },
      { "id": "b2", "events": [{"id": "e4", "do": "shot", "on": "theon", "size": "chest"}, {"id": "e5", "do": "use", "who": "theon", "what": "shield", "how": "guard"}, {"id": "e6", "do": "say", "who": "theon", "text": "ここは、通さない。"}] },
      { "id": "b3", "events": [{"id": "e7", "do": "shot", "on": "niko", "size": "chest"}, {"id": "e8", "do": "say", "who": "niko", "text": "よし、そのままだ。"}] }] }] }
```

- 青い盾でなく丸い木の盾にする: `shield` の `values` を `{ "shape": "round", "stuff": "oak" }` にする
- 騎士風の盾にする: `shield` の `values` を `{ "shape": "pointed", "stuff": "steel" }` にする

<!-- 確かめた版 1-1dda06 -->
