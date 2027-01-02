# 片手で持つ長槍・薙刀・グングニル（Gungnir）・三叉槍・二叉槍

木の長い柄の先に木の葉の形の穂先、反対の端に石突きが付いた槍。長さは約2 mで、人の背より高い。
片手で体のわきに立て、構えると腰の高さから穂先を前へ向ける。神話の槍には、隻眼と双翼をあしらったグングニルや、宝石と波形の飾りを付けた三叉槍がある。

- 使える所: JSON の台本
- 別名: 薙刀、なぎなた、長刀、naginata、槍、やり、長槍、矛、ほこ、穂先の付いた長柄、武器、武具、兵士の槍、番兵の槍、spear、lance、pike、北欧神話の神具、グングニル、神槍グングニル、オーディンの槍、オーディンの武器、神の槍、隻眼と双翼の槍、Gungnir、三叉の矛、海神の槍、ポセイドンの三叉槍、ポセイドンの三叉の矛、ハデスの二叉槍、ハデスの二叉の矛、トライデント、trident、bident
- 向く: 番兵が槍を手に道をふさいで話す場面、兵士が槍を立てて歩く場面、北欧神話のオーディンが隻眼と双翼の槍を構える場面、ポセイドンとハデスがそれぞれの槍を立てて登場する場面
- 向かない: 突く、投げる場面
- 置き方: `stages/stone-town`（町と街灯を無し）の `centre` に持つ人、`centre-beside` に相手。初めから持たせると立てて持って立つ。床には横に寝る
- 撮り方: 持つ人と相手を入れた全身の寄りで、構えた穂先まで入る。立てて持つと穂先が画面の上に切れることがあり、胸までの寄りでは柄だけになる
- 注意: 相手がすぐ前（約0.8 m）にいるときの構えと斬り下ろしは、穂先が相手のわきを通る
- グングニル: [オーディンに持たせる台本](../../docs/gungnir.md)では `blade` を `gungnir`、`long` を2.2にする。立てた槍は引きで撮ると石突きから穂先まで入る。横から全身を撮ると、構えた穂先の眼と翼が見える
- 近い物: `props/blade` は片手で振る抜き身の剣で、長さは約95 cm

| 値 `blade` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `leaf` | 槍 | やり、長槍、矛、spear | 穂先が木の葉のように両側へ広がり、中央がとがる |
| `naginata` | 薙刀 | なぎなた、長刀、naginata | 中世の武者が持つ長柄の武具。幅の広い片刃が柄の先から大きく反る |
| `gungnir` | グングニル | オーディンの槍、隻眼と双翼の槍、Gungnir | 青銀の刃に金の稜線。刃の根元には金で縁取った眼と幅20 cmの双翼。藍黒の柄に金帯 |
| `trident` | ポセイドンの三叉槍 | 三叉の矛、海神の槍、トライデント、trident | ポセイドンが体の横に立てる金色の三叉の矛。青緑の石を左右の渦飾りで囲み、中央の穂先が一段高い |
| `bident` | 二叉槍 | ハデスの二叉槍、ハデスの二叉の矛、冥王の矛、bident | 冥王ハデスが片手で立てる二叉の槍。黒鉄の穂が二本並び、分かれ目に赤い石が付く |

色だけの値: 木の柄は `wood` の `walnut` が濃い茶、`oak` と `beech` が薄い木の色。グングニルは `wood` と `metal` を変えても配色は同じ。

番兵が槍を立てて立ち、通ろうとする人を止める台本。

```json
{ "format": 2, "title": "番兵の槍", "seed": 1,
  "stages": {"here": {"name": "けいこ場", "like": "stone-town", "values": {"town": "none", "centre": "none", "floor": "earth", "lamps": "none", "benches": 0, "bins": 0, "planters": 0, "tables": 0}}},
  "cast": [{"id": "theon", "name": "テオン", "person": {"seed": 612, "sex": 1, "age": 28, "costume": "ancient.soldier"}},
    {"id": "niko", "name": "ニコ", "person": {"seed": 2566, "sex": 1, "age": 38, "costume": "ancient.soldier"}}],
  "props": [{"id": "spear", "name": "槍", "prop": "spear"}],
  "scenes": [{ "id": "s1", "title": "番兵の槍", "stage": "here", "time": "day", "seen": "as-film",
    "begins": {"at": {"theon": "centre", "niko": "centre-beside", "spear": "theon"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "theon", "size": "far", "with": "niko"}, {"id": "e2", "do": "say", "who": "niko", "text": "ここを通してもらえませんか。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "theon", "size": "whole", "with": "niko"}, {"id": "e4", "do": "use", "who": "theon", "what": "spear", "how": "ready"}, {"id": "e7", "do": "say", "who": "theon", "text": "ここから先は通せません。"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "niko", "size": "chest"}, {"id": "e6", "do": "say", "who": "niko", "text": "では、待たせてもらいます。"}] }] }] }
```

- 穂先と石突きを金色にする: `spear` に `"values": { "metal": "brass" }` を足す

<!-- 確かめた版 3-b946c7 -->
