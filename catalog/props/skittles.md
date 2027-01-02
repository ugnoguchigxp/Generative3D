# 数を数える木のピン（床に一列に並べたピン）

首に赤い輪が一本ある、木を丸く挽いた形のピンが、床に一列に立つ。初めの値は3本で、高さは大人の膝より低い。淡い色の平らな陰影で、木目は見えない簡素な絵柄。

- 使える所: JSON の台本
- 別名: 木のピン、ピン、ボウリングのピン、ボーリングのピン、九柱戯、ナインピンズ、おもちゃのピン、木のおもちゃ、遊び道具、木製のピン、数の勉強、skittles、ninepins、bowling pins、wooden pins
- 向く: 子どもに数を教えるため、床に並べたピンを人が指さして、一本、二本、三本と数える場面。本数の違うピンを見せて、数の大小を比べる画
- 向かない: 球を転がしてピンを倒す場面（倒れる動きは無い）。人が手に取る、並べ替える場面（持てない）
- 置き方: 床に置く。`stages/stone-square` なら人は `square`、ピンは `square-beside` で、指さす人とピンが1枚に入る
- 撮り方: 胸までの寄りなら5本、接写は4本まで入る。隣に人が立つと、服が画面の端に映り込む。横からは重なって数えにくい
- 注意: 9本並べるなら、5本と4本の2つを `square` と `square-beside` に置く
- 近い物: 大きな数を、たてと横の掛け算で数える図は `props/sheepflock`

値 `many` は本数（1〜5）、`high` は高さ（0.12〜0.45 m）。`wood` は色だけで、`walnut` は濃い茶になる。

人がピンを指さして数える台本。このまま動く。

```json
{ "format": 2, "title": "ピンを数える", "seed": 1,
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } }],
  "props": [{ "id": "pins", "name": "木のピン", "prop": "skittles", "values": { "many": 3 } }],
  "scenes": [{ "id": "s1", "title": "広場", "stage": "stone-square", "time": "day", "seen": "as-film",
    "begins": { "at": { "ann": "square", "pins": "square-beside" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "pins", "with": "ann", "size": "knees", "from": "back" }, { "id": "e2", "do": "look", "who": "ann", "at": "pins" },
        { "id": "e3", "do": "gesture", "who": "ann", "how": "point", "to": "pins" }, { "id": "e4", "do": "say", "who": "ann", "text": "一本、二本、三本。" }] },
      { "id": "b2", "events": [{ "id": "e5", "do": "shot", "on": "pins", "size": "chest" }, { "id": "e6", "do": "wait", "long": "long" }] }] }] }
```

- 本数を変える: `values` の `many` を 1〜5 にし、台詞の数え方も替える
- 色を濃くする: `values` に `"wood": "walnut"` を足す

<!-- 確かめた版 1-83c334 -->
