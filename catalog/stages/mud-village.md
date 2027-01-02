# 井戸のある、乾いた土地の土壁の村

固い土の広場を、平らな屋根の土の家が囲む。奥に屋根の付いた井戸と石のベンチ、右に大木が1本、たいまつが立つ。家の向こうは砂色の丘。

- 使える所: JSON の台本
- 別名: 土の家の村、泥の家、日干し煉瓦の村、砂漠の村、オアシスの村、中東の村、古代の町、乾いた村、井戸端、井戸のある広場、adobe village、desert village、well
- 向く: 旅人が村に着いて、村の人から水をもらう場面。井戸のそばで師と弟子や村人が話す場面
- 向かない: 土の家の中で話す場面（扉は開かない）。部屋は `stages/room`
- 置き方: 村の人は `centre`、訪ねる人は `left` から `centre-beside` へ歩くと手渡しできる
- 人の後ろ: 井戸、石のベンチ、土の家と丘
- 撮り方: 手渡しは `medium` で二人の全身が入る。話す顔は相手の肩越し
- 値: 遠くの景色や地面を替えて、作品では古代ギリシャの町やナイル川の島にも使っている
- 時間: 夜は星空になり、家の窓とたいまつに明かりがつく
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする。`winter` で葉が落ちる
- 近い物: 石の家と泉の町は `stages/stone-town`、砂の上を歩く道は `stages/sand-road`

村の人が、歩いてきた旅人に水の器を渡す台本。このまま動く。

```json
{ "format": 2, "title": "井戸の水を一杯", "seed": 1,
  "cast": [
    {"id": "hana", "name": "ハナ", "person": {"seed": 1, "sex": 0, "age": 35, "costume": "ancient.citizen"}},
    {"id": "yona", "name": "ヨナ", "person": {"seed": 2, "sex": 1, "age": 40, "costume": "ancient.traveller"}} ],
  "props": [{"id": "cup", "name": "器", "prop": "mug", "values": {"high": 0.095, "wide": 0.11, "ear": "none", "drink": "water", "stuff": "terracotta"}}],
  "scenes": [
    {"id": "s1", "title": "村の広場", "stage": "mud-village", "time": "day", "seen": "as-film", "begins": {"at": {"hana": "centre", "cup": "hana", "yona": "left"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "yona", "to": "centre-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "shot": "medium"},
        {"id": "e4", "do": "say", "who": "hana", "text": "井戸の水です。どうぞ。"},
        {"id": "e5", "do": "give", "who": "hana", "what": "cup", "to": "yona"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "yona", "with": "hana", "how": "over-shoulder"},
        {"id": "e7", "do": "say", "who": "yona", "text": "ありがとう。生き返ります。"} ] },
      { "id": "b4", "events": [
        {"id": "e8", "do": "shot", "on": "hana", "with": "yona", "how": "over-shoulder"},
        {"id": "e9", "do": "say", "who": "hana", "text": "日が落ちるまで、休んでいきなさい。"} ] } ] }] }
```

- 夜にする: 場面の `time` を `night` にする

<!-- 確かめた版 2-124af0 -->
