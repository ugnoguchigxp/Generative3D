# 黒電話（ダイヤル式の黒い固定電話）

黒い台の斜めの面に、穴の並んだ丸いダイヤルがあり、上に受話器が載る。横にコードが輪になって垂れる。
幅約26 cmの、卓上のダイヤル式電話。

- 使える所: JSON の台本
- 別名: 黒電話、ダイヤル電話、ダイヤル式電話、固定電話、家の電話、電話機、昔の電話、昭和の電話、rotary phone、telephone
- 向く: 机の上の電話を見ながら、人が知らせを待つ場面。黒電話を大きく映す場面
- 向かない: 受話器を取る、ダイヤルを回す場面（置くだけの物。事務所で受話器を持つ場面は `props/receiver`）
- 置き方: `stages/room` の机の上の `table-middle` に置き、人は `behind-table` に立たせる
- 撮り方: 向き（`from`）を書かずに物だけに寄る接写で、机の上でも床でも正面からダイヤルの数字の輪と受話器が見える
- 近い物: 赤い公衆電話は `props/red-payphone`、緑の公衆電話は `props/payphone`、今の事務所の電話機は `props/deskphone`

女性が机の黒電話を見て話す台本。このまま動く。

```json
{"format": 2, "title": "黒電話を待つ", "seed": 1, "stages": {"heya": {"name": "部屋", "like": "room", "values": {}}}, "cast": [{"id": "ann", "name": "みどり", "person": {"seed": 8, "sex": 0, "age": 30, "costume": "today.office"}}], "props": [{"id": "it", "name": "黒電話", "prop": "rotary-phone"}], "scenes": [{"id": "s1", "title": "黒電話を待つ", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "behind-table", "it": "table-middle"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "it", "size": "knees"}, {"id": "e2", "do": "look", "who": "ann", "at": "it"}, {"id": "e3", "do": "say", "who": "ann", "text": "そろそろ、電話が来るはずです。"}]}, {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "it", "size": "close", "from": "front"}, {"id": "e5", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 2-cc2661 -->
