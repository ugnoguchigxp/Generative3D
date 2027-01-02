# 速さのカード（操縦室に立てる着陸速度の表）

手のひらほどの白いカードが黒い台に立つ。上に 122000（重さ、ポンド）、下に 227、177、152、赤枠の 132 と速さが並ぶ。数字は角ばった字で、旅客機の操縦室を調べた論文の話を元に、簡単にした作り。

- 使える所: JSON の台本
- 別名: 速度カード、速さの表、着陸速度、Vスピード、スピードカード、数字のカード、メモ立て、操縦室の表、パイロット、飛行機、コックピットの表、ノットの表、landing speed card、knots、speed card、V-speed card
- 向く: 副操縦士がカードを見て着陸の速さを読み上げる場面
- 向かない: カードを手に取る、書き換える場面（置くだけ）
- 置き方: `stages/cockpit`（`style` は `classic`）の `card-stand` に置く。文字の面は操縦する人の側を向く
- 撮り方: 数字を読ませるなら `card-near`。補助席側など後ろからの寄りは裏の黒い板になる
- 近い物: 赤い目印の付いた丸い計器は `props/airspeed`

操縦室で、副操縦士が立ててあるカードを読む台本。このまま動く。

```json
{"format": 2, "title": "速さのカード", "seed": 1, "stages": {"jet": {"name": "操縦室", "like": "cockpit", "values": {"style": "classic"}}}, "cast": [{"id": "copilot", "name": "副操縦士", "person": {"seed": 4, "sex": 0, "age": 34, "costume": "work.pilot"}}], "props": [{"id": "card", "name": "速さのカード", "prop": "speedcard"}], "scenes": [{"id": "s1", "title": "速さのカード", "stage": "jet", "time": "day", "seen": "as-film", "begins": {"at": {"copilot": "first-officer", "card": "card-stand"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "past-the-first-officer"}, {"id": "e2", "do": "sit", "who": "copilot", "on": "first-officers-seat"}]}, {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "copilot", "size": "close", "from": "side"}, {"id": "e4", "do": "look", "who": "copilot", "at": "card"}, {"id": "e5", "do": "say", "who": "copilot", "text": "着陸の速さは、百三十二ノット。"}]}, {"id": "b3", "events": [{"id": "e6", "do": "shot", "shot": "card-near"}, {"id": "e7", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-f89c88 -->
