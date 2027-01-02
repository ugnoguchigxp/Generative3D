# 緑の公衆電話（硬貨とカードで掛ける押しボタン式）

緑の箱の左に受話器が縦に掛かり、「10円」「100円」の投入口、小さな表示窓、カードの差し込み口、押しボタン、赤い丸ボタンがある。
高さ約32 cmの、日本の公衆電話の形。

- 使える所: JSON の台本
- 別名: 公衆電話、緑の公衆電話、緑電話、カード式公衆電話、テレホンカードの電話、テレカ、電話ボックスの電話、駅の電話、電話機、payphone、public telephone、card phone
- 向く: テレホンカードや硬貨で掛ける公衆電話を、人が説明する場面。公衆電話の表を大きく映す場面
- 向かない: 受話器を取る、カードを入れる動きを見せる場面（置くだけの物。受話器を持つ場面は `props/receiver`）
- 置き方: `stages/room` の机の上の `table-middle` に置き、人は `behind-table` に立たせる
- 撮り方: 向き（`from`）を書かずに物だけに寄る接写で、机の上でも床でも正面から投入口と押しボタンが見える
- 近い物: 10円玉だけのダイヤル式の赤電話は `props/red-payphone`、家の黒電話は `props/rotary-phone`

男が机の公衆電話を見て話す台本。このまま動く。

```json
{"format": 2, "title": "緑の公衆電話", "seed": 1, "stages": {"heya": {"name": "部屋", "like": "room", "values": {}}}, "cast": [{"id": "ann", "name": "健一", "person": {"seed": 5, "sex": 1, "age": 38, "costume": "today.office"}}], "props": [{"id": "it", "name": "公衆電話", "prop": "payphone"}], "scenes": [{"id": "s1", "title": "緑の公衆電話", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "behind-table", "it": "table-middle"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "it", "size": "knees"}, {"id": "e2", "do": "look", "who": "ann", "at": "it"}, {"id": "e3", "do": "say", "who": "ann", "text": "カードを入れて、電話をかけます。"}]}, {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "it", "size": "close", "from": "front"}, {"id": "e5", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 2-b34a3b -->
