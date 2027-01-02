# 立ち見の人たち（黙って見守る、または拍手する見物人の群れ）

顔の目鼻を描かない角ばった形の大人と子どもが、横に並んで立つ。服は、シャツとズボン、スカート、背広など、くすんだ色の今ふうの物。初めは6人で、静かに立つ。

- 使える所: JSON の台本
- 別名: 見物人、観客、観衆、群衆、群集、人混み、聴衆、野次馬、立ち見客、ギャラリー、エキストラ、モブ、crowd、bystanders、audience
- 向く: 演説や講演を話し手の後ろで聴衆が聞き、終わりに拍手する場面、広場や会場の奥に人の気配がほしい場面
- 向かない: 一人一人がしゃべる、表情を見せる場面（人物を置く）。段の席に座る観客は `props/tierseats`、兵の列は `props/ranks`
- 置き方: 平らで人の通らない床に置く。部屋なら `stages/room` の `behind-the-middle`（机を無しにした、奥行き9 m以上の部屋にある。値 table を none に）。通り抜けはできない
- 向き: `front` は立ち位置の正面向き。部屋では客席側を向き、広場の `tower` では背中が映る
- 撮り方: 話す人の全身や胸までの寄りで、後ろに群衆が入る。群れ自体への胸までの寄りや接写は頭が切れる。横に広いので端は画面の外になる
- 時間: 拍手は `does` を `clap` にした物。静かな物と同じ並びで、場面の切り替えで差し替える

| 値 | 起きること |
| --- | --- |
| `count`・`columns` | 人数と、横に並ぶ数。6人で幅約4.6 m。あふれた人は後ろの列になる |
| `age` | `mixed`（大人と子ども）、`child`（背が低い）、`young`・`middle`（大人）、`elder`（白髪） |
| `does` | `watch` は立って見る。`clap` は胸の前で手を打つ |
| `facing` | `front`・`back`・`left`・`right` に体の向きが変わる |
| `seed` | 別の顔ぶれ |

話し手の後ろで聴衆が聞き、次の場面で拍手する台本。このまま動く。

```json
{ "format": 2, "title": "聞き手の前で", "seed": 1,
  "stages": { "hall": { "name": "部屋", "like": "room", "values": { "table": "none", "wide": 10, "deep": 9, "high": 4 } } },
  "cast": [{ "id": "ken", "name": "健", "person": { "seed": 9, "sex": 1, "age": 45 } }],
  "props": [{ "id": "crowd", "name": "見物人", "prop": "onlookers", "values": { "count": 11, "columns": 6, "seed": 157 } },
    { "id": "clap", "name": "拍手する人", "prop": "onlookers", "values": { "count": 11, "columns": 6, "seed": 157, "does": "clap" } }],
  "scenes": [
    { "id": "s1", "title": "聞き手の前で", "stage": "hall", "time": "day", "seen": "as-film",
      "begins": { "at": { "ken": "floor-middle", "crowd": "behind-the-middle" } },
      "beats": [
        { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "ken", "size": "whole" }, { "id": "e2", "do": "say", "who": "ken", "text": "今日は、集まってくれてありがとう。" }] },
        { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "ken", "size": "chest" }, { "id": "e4", "do": "say", "who": "ken", "text": "これから、大事な話をします。" }] }] },
    { "id": "s2", "title": "拍手", "stage": "hall", "time": "day", "seen": "as-film",
      "begins": { "at": { "ken": "floor-middle", "clap": "behind-the-middle" } },
      "beats": [
        { "id": "c1", "events": [{ "id": "f1", "do": "shot", "on": "ken", "size": "whole" }, { "id": "f2", "do": "say", "who": "ken", "text": "聞いてくれて、ありがとう。" }] }] }] }
```

- 子どもの群れにする: `values` に `"age": "child"` を足す
- 人数を増やす: `values` の `count`（1〜60）と `columns`（横の列、1〜12）を変える。30人・10列は話し手の後ろに収まった。60人では話し手の周りや手前にも立つ

<!-- 確かめた版 1-a29594 -->
