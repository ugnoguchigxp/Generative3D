# 赤い公衆電話（10円玉で掛けるダイヤル式の赤電話）

赤い箱の上に赤い受話器が載り、表に丸いダイヤル、「10円」の投入口、返却口がある。
高さ約30 cmの卓上の公衆電話で、10円の表示がある日本の赤電話の形。

- 使える所: JSON の台本
- 別名: 赤電話、赤い電話、公衆電話、ピンク電話、ダイヤル式公衆電話、10円電話、十円玉の電話、店先の電話、昭和の電話、red payphone、payphone、public telephone
- 向く: 人が机の赤電話を前に、十円で掛ける話をする場面。10円の表示がある赤電話を大きく映す場面
- 向かない: 受話器を取る、硬貨を入れる動きを見せる場面（置くだけの物。受話器を持つ場面は `props/receiver`）
- 置き方: `stages/room` の机の上の `table-middle` に置き、人は `behind-table` に立たせる
- 撮り方: 向き（`from`）を書かずに物だけに寄る接写で、机の上でも床でも正面から「10円」とダイヤルが見える
- 近い物: 押しボタンとカードの緑の公衆電話は `props/payphone`、家の黒電話は `props/rotary-phone`

女性が机の赤電話を見て話す台本。このまま動く。

```json
{"format": 2, "title": "店先の赤電話", "seed": 1, "stages": {"heya": {"name": "部屋", "like": "room", "values": {}}}, "cast": [{"id": "ann", "name": "みどり", "person": {"seed": 8, "sex": 0, "age": 30, "costume": "today.office"}}], "props": [{"id": "it", "name": "赤電話", "prop": "red-payphone"}], "scenes": [{"id": "s1", "title": "店先の赤電話", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "behind-table", "it": "table-middle"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "it", "size": "knees"}, {"id": "e2", "do": "look", "who": "ann", "at": "it"}, {"id": "e3", "do": "say", "who": "ann", "text": "十円玉を入れて、ダイヤルを回します。"}]}, {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "it", "size": "close", "from": "front"}, {"id": "e5", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 2-275120 -->
