# 片手で構える丸盾、尖り盾とアテナ・アレスの盾

板の表に十字の帯と中央の丸い金具を打ち、縁を金属で巻いた盾。裏の横棒を片手で握って持つ。
直径は約54 cmで、立った人の胸から腰にかかる大きさ。神話の丸盾では、十字の帯に代わってフクロウや交差する槍の浮き彫りが表を覆う。

- 使える所: JSON の台本
- 別名: 盾、楯、たて、丸盾、手持ちの盾、防具、武具、戦道具、兵士の盾、騎士の盾、スパルタの盾、青い盾、shield、buckler、アテナの盾、アテナの丸盾、アレスの盾、アレスの丸盾、フクロウの丸盾、交差槍の丸盾、軍神の盾、ギリシャ神話、aspis
- 向く: 兵士や番兵が盾を前に構えて相手を通さない場面、古代の兵士の身じたくを全身で見せる場面、アテナやアレスが盾を構えて紋章を見せる場面
- 向かない: 剣や矢を盾で受けて弾く場面（受ける動きは無い。剣で受けるなら `props/blade`）、背に負ったり腕に着けたりして歩く姿
- 置き方: `stages/plain-road` の `road-middle` に持つ人、`road-middle-beside` に相手。初めから持たせるには、盾の始まる所を持つ人にする
- 置いた姿: 床では表を下にして伏せ、裏の握りが上を向く。表の帯と金具は床に置いたままでは見えない
- 撮り方: 構えは全身の寄りで横から腕と盾の位置が分かる。持つ人を狙った胸までの寄りは、顔の下に盾の表が大きく入る。紋章全体は構えている間に膝までの寄りで撮る
- 時間: 構えるのはその拍の声が終わるまで。終わると腰を伸ばし、盾の表が横を向く

| 値 `shape` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `round` | 丸盾 | 円盾、round shield | 直径約54 cmの丸い板に十字の帯と丸い金具 |
| `pointed` | 尖り盾 | 騎士の盾、pointed shield | 下がとがった高さ約67 cmの縦長の盾 |
| `owl` | アテナの盾 | アテナの丸盾、フクロウの盾、梟の丸盾、Athena | 紺地に大きな目の金の梟と二枝の葉飾り |
| `ares` | アレスの盾 | アレスの丸盾、軍神の盾、交差槍の丸盾、Ares | 赤銅色の放射文の内側で二本の槍が交差する |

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

<!-- 確かめた版 1-9598f3 -->
