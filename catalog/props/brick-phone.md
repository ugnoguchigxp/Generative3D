# 大型携帯電話（長いアンテナの付いた初期の携帯電話）

灰色がかった白い縦長の箱に、黒い長いアンテナが立つ。表にはスピーカーの溝、赤い数字の小さな画面、数字のボタンが並ぶ。
アンテナを入れた高さは約35 cmで、今の携帯電話よりずっと大きい、初期の携帯電話の形。

- 使える所: JSON の台本
- 別名: 大型携帯電話、携帯電話、携帯、初期の携帯電話、昔の携帯、肩掛け電話、ショルダーホン、れんが型携帯、アンテナの電話、brick phone、cellular phone、mobile phone
- 向く: 昔の携帯電話の大きさを、人が手に持って見せる場面。床に置いた実物を大きく映す場面
- 向かない: 耳に当てて通話する場面（`props/phone`）
- 置き方: `stages/room`（机を無し（値 table を none）、幅8・奥行き7）の `floor-middle` で、人に初めから持たせる
- 撮り方: 手に持った接写で数字のボタンが見える。床に置いた物の接写では、赤い画面とアンテナまで入る
- 近い物: 折りたたむ少し後の形は `props/flip-phone`、今の形は `props/smartphone`

男が大型携帯電話を持って話す台本。このまま動く。

```json
{"format": 2, "title": "大きな携帯電話", "seed": 1, "stages": {"heya": {"name": "部屋", "like": "room", "values": {"table": "none", "wide": 8, "deep": 7}}}, "cast": [{"id": "ann", "name": "健一", "person": {"seed": 5, "sex": 1, "age": 38, "costume": "today.office"}}], "props": [{"id": "it", "name": "大型携帯電話", "prop": "brick-phone"}], "scenes": [{"id": "s1", "title": "大きな携帯電話", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "floor-middle", "it": "ann"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e2", "do": "say", "who": "ann", "text": "昔の携帯電話は、こんなに大きかったんです。"}]}, {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "close"}, {"id": "e4", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-0e7b93 -->
