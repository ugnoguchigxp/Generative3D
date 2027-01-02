# 土間といろりのある昔の農家の中

土の土間に長い作業台とかまどがあり、奥の一段高い板の間にいろりと鉄瓶がある。白い引き戸、格子窓、臼と杵、俵、かごがあり、戸口の外は緑の丘。日本の昔の農家を思わせる作りで、手前の壁と屋根は無い。

- 使える所: JSON の台本
- 別名: 古民家、農家、土間、いろり、囲炉裏、かまど、板の間、いろり端、囲炉裏端、昔の家、田舎の家、昔話の家、日本家屋、昔の台所、old Japanese farmhouse、irori
- 向く: 昔話で、帰宅した人を家の者がいろりのそばで迎える場面。夕方に家族が向き合って話し合う場面
- 向かない: 今の家の台所で料理する場面（`stages/kitchen`）。板の間に上がって歩き回る場面（歩けるのは土間だけ）
- 置き方: 戸口は `door`、台の向こうは `table`（腰から下は台に隠れる）、腰かける人は `step`。かまどの上の物は置き場 `stove-top`
- 人の後ろ: 台の人の後ろは格子窓と引き戸、縁に座る人の後ろはいろりと引き戸、戸口の人の後ろは外の丘
- 撮り方: 縁に座る人へのひざまでの寄りで、いろりの火と鉄瓶も入る
- 注意: 戸口の人をほかの人と2人で寄ると、手前の臼の杵が体に重なることがある
- 注意: 台の人が縁の人に話すと、引き気味の寄りでは横顔や背中がちになる
- 近い物: 値から作る畳の和室は `stages/room`（`style` を `japanese`）
夕方、母が戸口から帰り、縁に腰かけた父と言葉を交わす台本。このまま動く。

```json
{"format": 2, "title": "土間の夕方", "seed": 1, "cast": [{"id": "hana", "name": "母", "person": {"seed": 3, "sex": 0, "age": 45, "costume": "oldJapan.villager"}}, {"id": "taro", "name": "父", "person": {"seed": 2, "sex": 1, "age": 50, "costume": "oldJapan.farmer"}}], "props": [], "scenes": [{"id": "s1", "title": "土間の夕方", "stage": "old-house", "time": "evening", "seen": "as-film", "begins": {"at": {"hana": "door", "taro": "step"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "wide"}, {"id": "e2", "do": "sit", "who": "taro", "on": "step-edge"}]}, {"id": "b2", "events": [{"id": "e3", "do": "shot", "shot": "wide"}, {"id": "e4", "do": "walk", "who": "hana", "to": "table"}]}, {"id": "b3", "events": [{"do": "shot", "shot": "medium", "id": "e5"}, {"do": "say", "who": "hana", "text": "ただいま戻りました。", "id": "e6"}]}, {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "taro", "size": "knees"}, {"id": "e8", "do": "say", "who": "taro", "text": "ごくろうさま。"}]}]}]}
```

<!-- 確かめた版 4-be4b3d -->
