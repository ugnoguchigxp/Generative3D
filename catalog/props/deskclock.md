# 置き時計（針が進む丸い机の時計）

茶色の丸い木の枠に白い文字盤、紺の針、数字は12・3・6・9だけの置き時計。人の顔ほどの大きさ（直径約0.23 m）。

- 使える所: JSON の台本
- 別名: 置き時計、時計、机の時計、丸い時計、文字盤、針時計、アナログ時計、掛けていない時計、会議の時刻、目印テープの時計、meeting time、clock、desk clock、table clock
- 向く: 会社で座っている人の前で針が早回りして、遅刻しそうだと気づく場面、三時の赤い目印へ針が進む場面
- 向かない: 好きな時刻を指させる場面（姿は `does` の4通りだけ）
- 置き方: `stages/room`（幅8、奥行き5.4）の `table-middle`。`faces` で文字盤を撮る側（例は `inside-door`）へ向ける
- 撮り方: 人の肩越しに時計を狙う接写で文字盤が読める。向きを決めずに置くと、裏の茶色い面が写ることがある
- 時間: 開くと、`races` は約3秒で二時すぎから四時へ、`nears` は赤テープの付いた二時台から約3秒で三時へ進み、そこで止まる
- 近い物: 石のおわん形の日時計は `props/bowldial`

| 値 `does` | 姿 |
| --- | --- |
| `plain` | 二時すぎを指して止まったまま |
| `races` | 開くと針が回り、四時あたりで止まる |
| `taped` | 開くと三時の縁に赤いテープが付く。針は九時台のまま |
| `nears` | テープが付いた姿で、開くと針が三時まで進む |

机の置き時計の針が早回りし、座っている人が立ち上がる台本。このまま動く。

```json
{"format": 2, "title": "三時を忘れる", "seed": 1, "stages": {"office": {"name": "会社", "like": "room", "values": {"wide": 8, "deep": 5.4, "high": 2.8}}}, "cast": [{"id": "junior", "name": "若い社員", "person": {"seed": 2, "sex": 1, "age": 24, "costume": "today.everyday"}}], "props": [{"id": "clock", "name": "置き時計", "prop": "deskclock", "values": {"does": "races"}}], "scenes": [{"id": "s1", "title": "三時を忘れる", "stage": "office", "time": "day", "seen": "as-film", "begins": {"at": {"junior": "behind-table", "clock": "table-middle"}, "faces": {"clock": "inside-door"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "junior", "size": "knees", "from": "side", "with": "clock"}, {"id": "e2", "do": "sit", "who": "junior", "on": "table-seat"}]}, {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "clock", "size": "close", "how": "over-shoulder", "with": "junior"}, {"id": "e4", "do": "comeOpen", "what": "clock"}, {"id": "e5", "do": "wait", "long": "long"}]}, {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "junior", "size": "knees", "from": "side", "with": "clock"}, {"id": "e7", "do": "stand", "who": "junior"}, {"id": "e8", "do": "say", "who": "junior", "text": "会議！"}]}]}]}
```

- 三時の赤い目印へ針が進む時計にする: `clock` の `values` を `{ "does": "nears" }` にする

<!-- 確かめた版 2-ec9204 -->
