# 石の橋が架かる、寺の庭の池

魚の泳ぐ池に、平たい石を渡した低い橋が架かり、敷石の道が続く。石灯籠、刈り込んだ植え込み、岩、桜と松があり、道の先には瓦屋根の門が立つ。日本の寺の庭を思わせる作り物の景色。

- 使える所: JSON の台本
- 別名: 日本庭園、庭園、寺の庭、お寺の池、池、池の橋、石の橋の庭、石橋の池、桜の庭、石灯籠、鯉の池、和風の庭、京都の庭、Japanese garden、temple pond
- 向く: 師と弟子や親子が庭を散歩して、橋の上で立ち止まって話す場面。年をとった人が池のそばで昔を思う場面
- 向かない: 水に入る、舟に乗る場面（立てるのは道と橋の上だけ）。睡蓮に覆われた池を見せるなら `stages/lily-pond`
- 置き方: 門の方から来る人は `path`、橋の手前は `path-end`、橋の上は `bridge`
- 人の後ろ: 橋の上の人の後ろは池と中の島。道に立つ人を相手の肩越しに撮ると、寺の門が入る
- 撮り方: 橋へ歩いた直後の `on-the-bridge` は背中が写る。話す顔は、その人への胸までの寄り
- 注意: `wide` では手前の大きな植え込みが、`path-end` の人の腰から下を隠す
- 近い物: 寺の建物の縁側は `stages/temple-veranda`、森の中の池は `stages/forest-pond`
娘が橋の手前へ来て、先生が橋の上から声をかける台本。このまま動く。

```json
{"format": 2, "title": "池の橋で", "seed": 1, "cast": [{"id": "sen", "name": "先生", "person": {"seed": 2, "sex": 1, "age": 50, "costume": "oldJapan.townsman"}}, {"id": "mio", "name": "娘", "person": {"seed": 1, "sex": 0, "age": 25, "costume": "oldJapan.villager"}}], "props": [], "scenes": [{"id": "s1", "title": "池の橋で", "stage": "garden-pond", "time": "day", "seen": "as-film", "begins": {"at": {"sen": "path-end", "mio": "path"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "wide"}, {"id": "e2", "do": "walk", "who": "mio", "to": "path-end-beside"}]}, {"id": "b2", "events": [{"id": "e3", "do": "shot", "shot": "wide"}, {"id": "e4", "do": "walk", "who": "sen", "to": "bridge"}]}, {"id": "b3", "events": [{"do": "shot", "shot": "on-the-bridge", "id": "e5"}, {"do": "look", "who": "sen", "at": "mio", "id": "e6"}, {"do": "look", "who": "mio", "at": "sen", "id": "e7"}]}, {"events": [{"do": "shot", "on": "sen", "size": "chest", "id": "e8"}, {"do": "say", "who": "sen", "text": "池の上は、涼しいよ。", "id": "e9"}], "id": "b4"}, {"id": "b5", "events": [{"id": "e10", "do": "shot", "on": "mio", "size": "chest"}, {"id": "e11", "do": "say", "who": "mio", "text": "いま、そちらへ参ります。"}]}]}]}
```

<!-- 確かめた版 4-932baf -->
