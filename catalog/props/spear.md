# 片手で立てて持つ、長い槍

木の長い柄の先に木の葉の形の穂先、反対の端に石突きが付いた槍。長さは約2 mで、人の背より高い。
片手で持つと、穂先を上にして体のわきに立てる。構えと斬り下ろしでは、穂先を前へ向けて腰のわきに構える。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 槍、やり、長槍、矛、ほこ、穂先の付いた長柄、武器、武具、兵士の槍、番兵の槍、spear、lance、pike
- 向く: 番兵が槍を手に道をふさいで話す場面、兵士が槍を立てて歩く場面、槍を前へ構える場面
- 向かない: 突く、投げる場面
- 置き方: `stages/stone-town`（町と街灯を無し）の `centre` に持つ人、`centre-beside` に相手。初めから持たせると立てて持って立つ。床には横に寝る
- 撮り方: 持つ人と相手を入れた全身の寄りで、構えた穂先まで入る。立てて持つと穂先が画面の上に切れることがあり、胸までの寄りでは柄だけになる
- 注意: 相手がすぐ前（約0.8 m）にいるときの構えと斬り下ろしは、穂先が相手のわきを通る
- 近い物: `props/blade` は片手で振る抜き身の剣で、長さは約95 cm

色だけの値: `wood` は `walnut` が濃い茶、`oak` と `beech` は薄い木の色。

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
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "theon", "size": "whole", "with": "niko"}, {"id": "e2", "do": "say", "who": "niko", "text": "ここを通してもらえませんか。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "theon", "size": "whole", "with": "niko"}, {"id": "e4", "do": "use", "who": "theon", "what": "spear", "how": "ready"}, {"id": "e7", "do": "say", "who": "theon", "text": "ここから先は通せません。"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "niko", "size": "chest"}, {"id": "e6", "do": "say", "who": "niko", "text": "では、待たせてもらいます。"}] }] }] }
```

- 穂先と石突きを金色にする: `spear` に `"values": { "metal": "brass" }` を足す

<!-- 確かめた版 2-b2010b -->
