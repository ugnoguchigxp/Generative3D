# 丸太の家に囲まれた、高い山のふもとの庭

土の庭を、急な屋根の丸太の家が囲み、濃い緑の木と高い山が後ろに見える。奥に屋根の付いた井戸、木のベンチ、たいまつがある。雪の日は屋根と木が白くなる。

- 使える所: JSON の台本
- 別名: 丸太小屋の村、ログハウス、北国の村、北欧の村、雪の村、山あいの集落、山小屋、農家の庭、開拓地、ヴァイキングの村、冬の庭先、log cabin、nordic village、snow
- 向く: 雪にとざされた山の村で、人が庭で冬を越す相談をする場面。北の国の神話や昔話で、家の前に人が集まる場面
- 向かない: 丸太小屋の中で火にあたる場面（扉は開かない）。部屋は `stages/room`
- 置き方: 一人を `centre`、歩いてくる人を `right` から `centre-beside` へ
- 人の後ろ: 丸太の家の壁と窓、井戸、ベンチ、山
- 撮り方: 話す顔は相手の肩越しか胸までの寄りで、後ろに丸太の家が入る
- 雪の日: 真ん中は踏み固められて、まわりより少し暗い
- 時間: 夜は家の窓とたいまつに明かりがつく
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする
- 近い物: 土の家の村は `stages/mud-village`、歩きながら話す山の道は `stages/mountain-trail`

雪の朝に、二人が庭で向き合って話す台本。このまま動く。

```json
{ "format": 2, "title": "雪の朝の庭", "seed": 1,
  "cast": [
    {"id": "sigrid", "name": "シグリ", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "medieval.northman"}},
    {"id": "orm", "name": "オルム", "person": {"seed": 2, "sex": 1, "age": 50, "costume": "medieval.northman"}} ],
  "props": [],
  "scenes": [
    {"id": "s1", "title": "丸太の家の庭", "stage": "log-yard", "time": "morning", "weather": "snow", "seen": "as-film", "begins": {"at": {"sigrid": "centre", "orm": "right"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "orm", "to": "centre-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "look", "who": "sigrid", "at": "orm"},
        {"id": "e4", "do": "look", "who": "orm", "at": "sigrid"},
        {"id": "e5", "do": "shot", "on": "orm", "with": "sigrid", "how": "over-shoulder"},
        {"id": "e6", "do": "say", "who": "orm", "text": "山の道は、雪でふさがった。"} ] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "on": "sigrid", "size": "chest"},
        {"id": "e8", "do": "say", "who": "sigrid", "text": "では、春までここにいればいい。"} ] },
      { "id": "b4", "events": [
        {"id": "e9", "do": "shot", "shot": "medium"},
        {"id": "e10", "do": "wait", "long": "long"} ] } ] }] }
```

- 夜にする: 場面の `time` を `night` にする

<!-- 確かめた版 2-477df4 -->
