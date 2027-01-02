# 初代iPhone（2007年の、丸いホームボタンのスマートフォン）

高さ約12 cmの小さな板で、表は黒い画面に四角い絵が並び、下に丸いボタンがある。裏は銀色で下の帯が黒く、りんごの印がある。
2007年の初代iPhoneがもと。画面の絵は変わらない。

- 使える所: JSON の台本
- 別名: 初代iPhone、アイフォン、アイフォーン、iPhone、スマホ、携帯電話、携帯、タッチパネル、アップル、first iPhone、smartphone、mobile phone
- 向く: 2007年の新しい電話を、人が手に持って話す場面。床に置いた実物を大きく映す場面
- 向かない: 耳に当てて通話する場面（`props/phone`）
- 置き方: `stages/room`（机を無し（値 table を none）、幅8・奥行き7）の `floor-middle` で、人に初めから持たせる
- 撮り方: 物を狙う接写で、両手の上に画面の上半分が映る。画面の絵を全部見せるのは、床に置いた物だけに寄る接写
- 近い物: 今の形のスマートフォンは `props/smartphone`、二つに折る電話は `props/flip-phone`

男が初代iPhoneを持って話す台本。このまま動く。

```json
{"format": 2, "title": "新しい電話を見せる", "seed": 1, "stages": {"heya": {"name": "部屋", "like": "room", "values": {"table": "none", "wide": 8, "deep": 7}}}, "cast": [{"id": "ann", "name": "健一", "person": {"seed": 5, "sex": 1, "age": 38, "costume": "today.office"}}], "props": [{"id": "it", "name": "初代iPhone", "prop": "first-iphone"}], "scenes": [{"id": "s1", "title": "新しい電話を見せる", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "floor-middle", "it": "ann"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e2", "do": "say", "who": "ann", "text": "これが、ボタンの少ない新しい電話です。"}]}, {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "close"}, {"id": "e4", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 2-ed74ab -->
