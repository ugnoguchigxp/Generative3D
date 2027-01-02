# 古代エジプトの文字で名前を書いた紙の立て札

二つ折りの生成り色の紙に、輪で囲んだ6つの絵の文字が並ぶ。幅60 cmの、大きめの立て札。
合図の後、下に赤い字で M I S A K I が順に現れる。古い絵の文字で今の日本の名前を書いた、図のための作り物。

- 使える所: JSON の台本
- 別名: 名前の紙、名札、立て札、卓上札、ネームカード、ヒエログリフ、象形文字、エジプト文字、カルトゥーシュ、王名枠、ミサキ、MISAKI、name card、hieroglyph、cartouche
- 向く: 自分の名前を古代エジプトの文字で書いた人が、机の上の紙を見せる場面。文字の下に読み方が順に出る画
- 向かない: MISAKI 以外の名前を見せる場面（字は変えられない）
- 置き方: `stages/room`（`style` は `western`、幅8・奥行き6・高さ3.2）の机の `table-middle` に置き、人は `behind-table` に立たせる
- 撮り方: 紙を狙う接写で、絵の文字と赤い字が大きく読める。人を狙う胸までの寄りは顔が入る
- 時間: 合図から2.4秒で6字がそろい、そのまま残る
- 注意: 字は机などに立てている間に現れる。手に持つと現れない
- 近い物: 王の名を読み解く大きな板は `props/namerings`

| 値 `does` | 姿 |
| --- | --- |
| `unread` | 絵の文字だけで、下は空いたまま |
| `name-read` | 下に赤い字で M I S A K I が現れる |

机に立てた名前の紙に、字が現れる台本。このまま動く。

```json
{ "format": 2, "title": "名前の紙", "seed": 1,
  "stages": {"study": {"name": "部屋", "like": "room", "values": {"style": "western", "wide": 8, "deep": 6, "high": 3.2}}},
  "cast": [{"id": "ann", "name": "美咲", "person": {"seed": 8, "sex": 0, "age": 24, "costume": "today.office"}}],
  "props": [{"id": "it", "name": "名前の紙", "prop": "nametag", "values": {"does": "name-read"}}],
  "scenes": [{ "id": "s1", "title": "名前の紙", "stage": "study", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "behind-table", "it": "table-middle"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "ann", "size": "chest"},
        {"id": "e2", "do": "say", "who": "ann", "text": "わたしの名前を、古い絵の字で書きました。"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "it", "size": "close"},
        {"id": "e4", "do": "comeOpen", "what": "it"},
        {"id": "e5", "do": "wait", "long": "long"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "it", "size": "close"},
        {"id": "e7", "do": "wait", "long": "long"} ] } ] }] }
```

- 字を出さない: `it` の `values` を `{ "does": "unread" }` にする

<!-- 確かめた版 1-97cdf1 -->
