# お寺の縁側と、白い砂の庭

瓦屋根の軒の下に板の縁側が長くのび、奥に障子が並ぶ。手前は白い砂の庭と踏み石で、縁側の端から見ると、筋を引いた砂、庭の岩、石灯籠、木立が見える。日本の寺を思わせる作り。

- 使える所: JSON の台本
- 別名: 縁側、寺の縁側、お寺、寺院、方丈、軒下、障子の廊下、枯山水の庭、石庭、禅寺、日本の寺、veranda、engawa、Japanese temple
- 向く: 二人が縁に腰かけて、庭を前に話す場面。学者たちが縁側に座って、調べ物の相談をする場面
- 向かない: 庭の砂の上に下りて歩き回る場面（立ち位置は板の上だけ）。庭を歩くなら `stages/garden-pond`
- 置き方: 腰かける二人は `edge`・`edge-beside`（足を庭へ下ろす）
- 人の後ろ: 縁に座る人の後ろは障子。縁側で向き合う人を相手の肩越しに撮ると、長い縁側の先が入る
- 撮り方: 腰かけた二人は `wide` か、一人へのひざまでの寄り。`medium` では足先が下で切れる
- 注意: 人のいない `medium`・`at-the-doors`・`at-the-post` は、障子と板ばかりになる
縁に腰かけた老人と娘が、庭の話をする台本。このまま動く。

```json
{"format": 2, "title": "縁側で話す", "seed": 1, "cast": [{"id": "sen", "name": "老人", "person": {"seed": 2, "sex": 1, "age": 65, "costume": "oldJapan.townsman"}}, {"id": "mio", "name": "娘", "person": {"seed": 1, "sex": 0, "age": 25, "costume": "oldJapan.villager"}}], "props": [], "scenes": [{"id": "s1", "title": "縁側で話す", "stage": "temple-veranda", "time": "day", "seen": "as-film", "begins": {"at": {"sen": "edge", "mio": "edge-beside"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "wide"}, {"id": "e2", "do": "sit", "who": "sen", "on": "veranda-edge", "already": true}, {"id": "e3", "do": "sit", "who": "mio", "on": "veranda-edge-beside", "already": true}, {"id": "e4", "do": "wait", "long": "long"}]}, {"id": "b2", "events": [{"id": "e5", "do": "shot", "shot": "medium"}, {"id": "e6", "do": "look", "who": "sen", "at": "mio"}, {"id": "e7", "do": "look", "who": "mio", "at": "sen"}, {"id": "e8", "do": "say", "who": "sen", "text": "よい庭だろう。"}]}, {"id": "b3", "events": [{"id": "e9", "do": "shot", "on": "mio", "size": "knees"}, {"id": "e10", "do": "say", "who": "mio", "text": "砂の筋が、波のようです。"}]}]}]}
```

<!-- 確かめた版 4-7d470b -->
