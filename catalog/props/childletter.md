# 子どもが絵を描いた手紙（宇宙ステーションと丸い水のクレヨン画）

薄い黄色の紙1枚で、片面は手書きの字の列、もう片面は宇宙ステーションと水色の丸い水、赤い「？」のクレヨン風の絵。
大きさは 0.19 × 0.25 m で、絵も字も簡素な描き方。

- 使える所: JSON の台本
- 別名: 子どもの手紙、手紙、絵手紙、お便り、質問の手紙、ファンレター、クレヨンの絵、子どもの絵、宇宙の絵、letter、drawing
- 向く: 科学館などで、子どもから届いた質問の手紙を人に届けて渡し、受け取った人が読む場面
- 向かない: 字を観客に読ませる画。大きな字や数字の画は `props/wordmark`
- 置き方: `stages/room`（幅9 m、奥行き6 m、机を無し）で、渡す人は `floor-middle-beside`、受け取る人は `floor-middle`
- 撮り方: 持った手紙は、膝までの寄りで顔と一緒に入る。胸までは手紙が下で切れる。紙を大きく見せるなら紙を狙った接写。前から映るのは絵の面で、字の面は持つ人の側にある
- 近い物: 字や地図だけの紙は `props/letter`。これは片面がステーションと水の絵

アンが子どもの手紙をケンに渡し、ケンが読む台本。このまま動く。

```json
{ "format": 2, "title": "子どもの手紙", "seed": 1,
  "stages": {"museum": {"name": "科学館", "like": "room", "values": {"style": "western", "wide": 9, "deep": 6, "table": "none"}}},
  "cast": [
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ken", "name": "ケン", "person": {"seed": 2, "sex": 1, "age": 25, "costume": "today.everyday"}}],
  "props": [{"id": "note", "name": "手紙", "prop": "childletter"}],
  "scenes": [
    { "id": "s1", "title": "手紙を渡す", "stage": "museum", "time": "day", "seen": "as-film",
      "begins": {"at": {"ann": "floor-middle-beside", "ken": "floor-middle", "note": "ann"}, "faces": {"ann": "ken", "ken": "ann"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "ken", "size": "knees", "with": "ann"},
          {"id": "e2", "do": "give", "who": "ann", "what": "note", "to": "ken"},
          {"id": "e3", "do": "say", "who": "ann", "text": "子どもから、手紙が届きました。"}] },
        { "id": "b2", "events": [
          {"id": "e4", "do": "shot", "on": "ken", "size": "knees", "from": "front"},
          {"id": "e5", "do": "look", "who": "ken", "at": "note"},
          {"id": "e6", "do": "say", "who": "ken", "text": "どうして水が丸く浮くの、と書いてある。"},
          {"id": "e7", "do": "wait", "long": "long"}] },
        { "id": "b3", "events": [
          {"id": "e8", "do": "shot", "on": "note", "size": "close"},
          {"id": "e9", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 2-19f1f6 -->
