# 一行を書いた紙（手書きの日本語に丸が付く紙）

机に置く大きめの紙（約47×51 cm）で、「あなたの仲間が／あなたと いっしょに／生きるように。」と手書きの日本語で書いてある。合図を出すと、「いっしょに」に青い丸が付き、後から「あなた」に赤い丸が付く。今の台所で二人が読み比べる話の小道具。

- 使える所: JSON の台本
- 別名: 書いた紙、文章の紙、手書きの紙、メモ、書き付け、一行の言葉、丸を付ける、読み方、言葉のカード、note、memo、paper with writing、handwritten note、worksheet
- 向く: 台所の食卓で二人が一行を読み、大切にする言葉に丸が付く場面
- 向かない: 字を書いていく場面（字は初めから全部ある）。ヘブライ語の原文を見せる場面（`props/scroll`）
- 置き方: `stages/kitchen` の `table-middle`。二人は `dining-end` と `dining-beside` で、食卓の丸椅子にすわる
- 撮り方: 紙を顔だけの寄りで上から撮ると字がまっすぐ読める。石畳の床に置いた胸までの寄りでは、向きによって字が上下逆や横向きになる
- 時間: 値 `rings` は合図の直後に青い丸、約5.5秒後に赤い丸。丸の付いた後はそのまま残る
- 近い物: 隠した一行を見せる物は `props/hiddenline`

| 値 `does` | 姿 |
| --- | --- |
| `bare` | 字だけ |
| `rings` | 合図の後に丸が二つ、順に付く |
| `ringed` | 初めから丸が二つある |

二人が食卓で一行を読み、言葉に丸が付く台本。

```json
{ "format": 2, "title": "二つの読み方", "seed": 1,
  "cast": [{"id": "haru", "name": "ハル", "person": {"seed": 2027, "sex": 1, "age": 33, "costume": "today.everyday", "wear": {"slung": "none"}}}, {"id": "nao", "name": "ナオ", "person": {"seed": 2026, "sex": -1, "age": 34, "costume": "today.smart", "wear": {"slung": "none"}}}],
  "props": [{"id": "slip", "name": "一行を書いた紙", "prop": "lineslip", "values": {"does": "rings"}}],
  "scenes": [{"id": "s1", "title": "二つの読み方", "stage": "kitchen", "time": "evening", "seen": "as-film", "begins": {"at": {"haru": "dining-end", "nao": "dining-beside", "slip": "table-middle"}, "faces": {"haru": "slip", "nao": "slip"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "haru", "size": "knees", "from": "front", "with": "nao"}, {"id": "e2", "do": "sit", "who": "haru", "on": "table-stool-end", "already": true}, {"id": "e3", "do": "sit", "who": "nao", "on": "table-stool-beside", "already": true}, {"id": "e4", "do": "look", "who": "nao", "at": "slip"}, {"id": "e5", "do": "look", "who": "haru", "at": "slip"}, {"id": "e6", "do": "say", "who": "nao", "text": "二人は、同じ一行を読んだんだよ。"}]},
      {"id": "b2", "events": [{"id": "e7", "do": "shot", "on": "slip", "size": "close", "height": "high"}, {"id": "e8", "do": "comeOpen", "what": "slip"}, {"id": "e9", "do": "say", "who": "nao", "text": "一人は、「いっしょに」。"}, {"id": "e10", "do": "say", "who": "nao", "text": "もう一人は、「あなた」。", "voice": {"after": 0.5}}]},
      {"id": "b3", "events": [{"id": "e11", "do": "shot", "on": "slip", "size": "close", "height": "high"}, {"id": "e12", "do": "wait", "long": "long"}, {"id": "e13", "do": "wait", "long": "long"}]},
      {"id": "b4", "events": [{"id": "e14", "do": "shot", "on": "haru", "size": "knees", "from": "front", "with": "nao"}, {"id": "e15", "do": "look", "who": "nao", "at": "haru"}, {"id": "e16", "do": "say", "who": "nao", "text": "ハルなら、どっちを大切にする？"}]}] }] }
```

- 初めから丸を付ける: `slip` の `values` を `{ "does": "ringed" }` にする
- 丸を付けない: `values` を `{ "does": "bare" }` にする

<!-- 確かめた版 1-0d6d85 -->
