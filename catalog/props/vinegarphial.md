# 酢の入った丸いびん（首の細いガラスのフラスコ）

丸い胴に細い首とコルク栓のある透明なガラスびんで、下半分に茶色い酢、手前に黄色い光の筋がある。
高さ約21 cm、胴の差し渡し約13 cm。手の中で見分けられるよう大きめ。17世紀のレーウェンフックの話に使う簡素な絵柄。

- 使える所: JSON の台本
- 別名: お酢、酢、酢のびん、ビネガー、フラスコ、丸びん、ガラスびん、瓶、調味料のびん、台所、酸っぱい、sour、実験用のびん、vinegar、vinegar bottle、flask、phial、bottle、round flask
- 向く: 相手にびんを掲げて見せ、お酢だと言う場面、机に置いた酢を接写する場面
- 向かない: 水に一滴落とす所は `props/vinegardrip`（手は小道具の一部）。注ぐ動きは無い
- 置き方: 持つ人に持たせて始め、相手と向き合わせる。机に置くなら `stages/room`（table は four）の `table-middle`
- 撮り方: 掲げる所は向き `front` の胸までの寄りで、びんと顔が入る。机の上は接写
- 時間: 掲げるのは、その組の声が終わるまで。声が終わると腰の高さに下ろす
- 近い物: 白く緑がかった水の細い小びんは `props/lakephial`

学者がお酢のびんを牧師に見せ、牧師が聞き返す台本。このまま動く。

```json
{ "format": 2, "title": "酢のびんを見せる", "seed": 1,
  "stages": {"study": {"like": "room", "name": "部屋", "values": {"style": "western", "window": "casement", "windows": 1, "table": "four", "wide": 7, "deep": 7, "high": 3, "floorStuff": "oak-floor", "wallStuff": "cream-wall", "switch": "none"}}},
  "cast": [{"id": "sc", "name": "学者", "person": {"seed": 1632, "sex": 1, "age": 50, "portrait": true, "origin": {"white": 1}, "hair": {"kind": "mediumWaves", "hat": "none"}, "look": {"hair": "brown", "beard": "none"}, "wear": {"top": "shirtVest", "over": "surcoat", "overColour": "#8f6237", "bottom": "breeches", "bottomColour": "#4f4538", "shoes": "loafers", "tights": "white", "necklace": "cravat", "slung": "none", "glasses": "none", "watch": "none", "belt": "none", "shoulders": "none"}}},
    {"id": "pe", "name": "牧師", "person": {"seed": 1677, "sex": 1, "age": 57, "portrait": true, "origin": {"white": 1}, "hair": {"kind": "elder", "hat": "none"}, "look": {"hair": "darkBrown", "beard": "none"}, "wear": {"top": "shirtVest", "over": "frockCoat", "overColour": "#2d2c31", "bottom": "breeches", "bottomColour": "#4f4538", "shoes": "loafers", "tights": "white", "necklace": "cravat", "slung": "none", "glasses": "none", "watch": "none", "belt": "none", "shoulders": "none"}}}],
  "props": [{"id": "vin", "name": "酢のびん", "prop": "vinegarphial"}],
  "scenes": [{ "id": "s1", "title": "酢のびんを見せる", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"sc": "floor-middle", "pe": "floor-middle-beside", "vin": "sc"}, "faces": {"sc": "pe", "pe": "sc"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "sc", "size": "chest", "from": "front"}, {"id": "e2", "do": "use", "who": "sc", "what": "vin", "how": "show", "on": "pe"}, {"id": "e3", "do": "say", "who": "sc", "text": "これは、お酢です。"}] },
      { "id": "b2", "events": [{"id": "e4", "do": "shot", "on": "pe", "size": "chest", "from": "front"}, {"id": "e5", "do": "say", "who": "pe", "text": "その水に、入れるのですか。"}] }] }] }
```

- 体の横へ掲げる: `use` の `on` を消すと、相手でなく体の横へ腕を伸ばして掲げる

<!-- 確かめた版 5-811da8 -->
