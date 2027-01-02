# 掘った穴（土を掘り返した場所。埋めた物が出てくる）

初めは地面の低い黒茶の土の盛り上がりで、掘ると、縁の盛り上がった長円の穴と、脇の土の山になる。差し渡しは約1 m。中に入れた物は掘ると見える。なめらかで簡素な絵柄。

- 使える所: JSON の台本
- 別名: 穴、掘り穴、穴掘り、土の穴、地面の穴、埋めた場所、埋蔵場所、隠し場所、宝の隠し場所、宝探し、発掘の穴、雪の穴、hole、pit、dug hole、dig site
- 向く: シャベルで掘って埋めた物を取り出す場面、生活のために溝を掘る場面、掘り返された跡を見つける場面
- 向かない: 墓を見せる場面（石の墓は `props/cairn`）。人が入る深い穴や落とし穴（中の広さは幅0.6 m、深さ0.3 m）
- 置き方: 掘る人と同じ立ち位置に置く。`stages/mountain-trail` の `trail-end` のような土の地面が合う。石畳では値 `ground` を `paving` にすると、外した敷石が周りに並ぶ
- 動き: シャベルを持つ人が掘ると、刃を入れるたびに穴が開き、終わりに中の物が見える。約7.5秒。手を使わず、ひとりでに開くこともできる
- 中身: 初めに穴を置き場にした物は、掘るまで見えず、開いたあと拾える。箱のように開く物は入れられない
- 撮り方: 掘る姿は横からの全身。中の物は、穴へのひざまでの寄りを高い位置から。話す拍は、穴を狙って人を添えた全身にすると顔と穴が入る
- 注意: 寄ると、土はつるりとした面だけに見える。字幕が出る拍は、穴が画面の下の端だと字幕の裏になる
- 近い物: 掘る道具は `props/shovel`。掘った場所そのものがこの物

男が山道を掘り、埋めた槌を取り出す台本。このまま動く。

```json
{ "format": 2, "title": "埋めた槌を掘る", "seed": 1,
  "cast": [{ "id": "goro", "name": "五郎", "person": { "seed": 7, "sex": 1, "age": 34, "costume": "oldJapan.farmer" } }],
  "props": [{ "id": "spade", "name": "シャベル", "prop": "shovel" },
    { "id": "hole", "name": "掘る場所", "prop": "dughole" },
    { "id": "jar", "name": "槌", "prop": "hammer" }],
  "scenes": [
    { "id": "s1", "title": "埋めた槌を掘る", "stage": "mountain-trail", "time": "day", "seen": "as-film",
      "begins": { "at": { "goro": "trail-end", "spade": "goro", "hole": "trail-end", "jar": "hole" }, "faces": { "goro": "hole" } },
      "beats": [
        { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "hole", "with": "goro", "size": "whole" }, { "id": "e2", "do": "look", "who": "goro", "at": "hole" }, { "id": "e3", "do": "say", "who": "goro", "text": "たしか、この下だ。" }] },
        { "id": "b2", "events": [{ "id": "e4", "do": "shot", "on": "goro", "from": "side", "size": "whole" }, { "id": "e5", "do": "use", "who": "goro", "what": "spade", "how": "dig", "on": "hole" }] },
        { "id": "b3", "events": [{ "id": "e6", "do": "shot", "on": "hole", "height": "high", "size": "knees" }, { "id": "e7", "do": "wait", "long": "long" }] },
        { "id": "b4", "events": [{ "id": "e8", "do": "shot", "on": "hole", "with": "goro", "size": "whole" }, { "id": "e9", "do": "putDown", "who": "goro", "what": "spade" }, { "id": "e10", "do": "say", "who": "goro", "text": "あったぞ！" }] },
        { "id": "b5", "events": [{ "id": "e11", "do": "shot", "on": "hole", "with": "goro", "size": "whole" }, { "id": "e12", "do": "pickUp", "who": "goro", "what": "jar" }] }] }] }
```

- 雪の地面にする: 穴の `values` を `{ "ground": "snow" }` にする。縁が白くなる
- 石畳にする: 穴の `values` を `{ "ground": "paving" }` にする。掘る前は敷き直した石が載り、掘ると周りへ外れる
- 掘らずに開ける: シャベルを使う出来事の代わりに `{ "do": "comeOpen", "what": "hole" }` を書く

<!-- 確かめた版 2-391f38 -->
