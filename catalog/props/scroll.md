# 巻物（机に広げた、ヘブライ語の一行が光る巻物）

二本の木の軸に巻いた紙を広げた巻物で、幅約50 cm。ほかの行は短い線だけで読めず、真ん中にヘブライ語の三つの言葉がある。合図を出すと、言葉の地が一つずつ金色になる。言葉は聖書のレビ記25章36の一行で、形は話のための簡素な絵。

- 使える所: JSON の台本
- 別名: 巻物、巻き物、まきもの、聖書の巻物、律法の巻物、トーラー、古文書、古い書物、本、ヘブライ語の書、レビ記、scroll、Torah scroll、parchment、manuscript
- 向く: 昔の学者やラビ（アキバなど）が机で経典の一行を読み上げ、言葉が光る場面、大人が筆を当てて字を習う勉強の場面
- 向かない: 日本語の文を読ませる場面（`props/lineslip`）。巻いて開く、書いた字が増える場面（この物は言葉が光るだけ）
- 置き方: `stages/room`（`style` は `middle-eastern`、幅と奥行き8 m）の `table-middle`。読む人は `behind-table` で机の椅子にすわる
- 撮り方: 字は巻物を顔だけの寄りで上から撮る。寄る向きを指定しなければ読む人の側から撮り、言葉が横に読める。膝上の寄りでは字は読めない
- 時間: 合図の約2秒で三つが光る。`with-lights` は11秒後に最後の一つだけが光り続ける
- 近い物: 開いた蘭書は `props/bookpage`

| 値 `does` | 合図の後 |
| --- | --- |
| `unlit` | 何も光らない |
| `line-lights` | 三つの言葉が順に光り、光ったまま |
| `with-lights` | 同じに光り、11秒後に下の一つだけが残る |

学者が机で巻物の一行を読み上げ、言葉が光る台本。

```json
{ "format": 2, "title": "同じ一行", "seed": 1,
  "stages": {"study": {"name": "書斎", "like": "room", "values": {"style": "middle-eastern", "wide": 8, "deep": 8, "high": 4}}},
  "cast": [{"id": "akiva", "name": "アキバ", "person": {"seed": 8120, "sex": 1, "age": 66, "costume": "ancient.teacher", "wear": {"slung": "none"}}}],
  "props": [{"id": "scroll", "name": "巻物", "prop": "scroll", "values": {"does": "line-lights"}}],
  "scenes": [{"id": "s1", "title": "同じ一行", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"akiva": "behind-table", "scroll": "table-middle"}, "faces": {"akiva": "scroll"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "akiva", "size": "knees", "from": "front", "with": "scroll"}, {"id": "e2", "do": "sit", "who": "akiva", "on": "table-seat", "already": true}, {"id": "e3", "do": "look", "who": "akiva", "at": "scroll"}, {"id": "e4", "do": "say", "who": "akiva", "text": "この一行を、読みましょう。"}]},
      {"id": "b2", "events": [{"id": "e5", "do": "shot", "on": "scroll", "size": "close", "height": "high"}, {"id": "e6", "do": "comeOpen", "what": "scroll"}, {"id": "e7", "do": "say", "who": "akiva", "text": "あなたの仲間が、あなたと、いっしょに、生きるように。"}]},
      {"id": "b3", "events": [{"id": "e8", "do": "shot", "on": "scroll", "size": "close", "height": "high"}, {"id": "e9", "do": "wait", "long": "long"}]},
      {"id": "b4", "events": [{"id": "e10", "do": "shot", "on": "akiva", "size": "knees", "from": "front", "with": "scroll"}, {"do": "say", "who": "akiva", "text": "いっしょに、生きる。", "id": "e11"}]}] }] }
```

- 光らせない: `scroll` の `values` を `{ "does": "unlit" }` にする
- 一語だけ残す: `values` を `with-lights` にし、b3 と同じ寄りの拍を5つ足す

<!-- 確かめた版 2-e68fe2 -->
