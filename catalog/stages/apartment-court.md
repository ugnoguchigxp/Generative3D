# 煉瓦のアパートに囲まれた中庭（馬小屋と丸石）

四方を何階もある赤煉瓦の集合住宅が囲み、丸石を敷いた広い中庭がある。奥の隅に板張りの馬小屋、戸口の石段とガス灯がある。百年ほど前の欧州の都市で、舞台に馬は含まれず小道具で置く。

- 使える所: JSON の台本
- 別名: 中庭、アパートの裏庭、集合住宅、共同住宅、煉瓦の建物に囲まれた広場、厩のある庭、20世紀初頭のベルリン、下町の路地裏、賢いハンス、馬の見世物、courtyard、tenement yard
- 向く: 見物人の前で、飼い主が馬に問いを出して足で答えさせる場面。調べに来た学者が馬を囲んで確かめる場面
- 向かない: 店や並木のある通りを歩く場面（代わりは `stages/shopping-street`）
- 置き方: 馬は `ring`、問う人は馬の右肩の `by-the-horse`、見物人は `right`
- 撮り方: 足元を低く撮る `the-hat` は、足を上げる馬の脚と飼い主が入り、馬の頭は切れる
- 人の後ろ: 胸までの寄りでは、煉瓦の壁と戸口、馬小屋が後ろに入る
- 近い物: 同じ中庭に張った布の中は `stages/canvas-tent`

飼い主が馬に数を聞き、馬が足でたたき、見物の人が驚く台本。このまま動く。

```json
{ "format": 2, "title": "中庭の馬", "seed": 1,
  "cast": [
    {"id": "osten", "name": "飼い主", "person": {"seed": 1904, "sex": 1, "age": 68, "costume": "gaslight.gentleman"}},
    {"id": "grete", "name": "見物の人", "person": {"seed": 1908, "sex": -1, "age": 34, "costume": "gaslight.maid"}}],
  "props": [
    {"id": "hans", "name": "馬", "prop": "horse", "values": {"breed": "trotter", "coat": "black", "star": "star", "tack": "halter"}}],
  "scenes": [{ "id": "s1", "title": "中庭の馬", "stage": "apartment-court", "time": "day", "seen": "as-film",
    "begins": {"at": {"hans": "ring", "osten": "by-the-horse", "grete": "right"}, "faces": {"osten": "hans", "grete": "hans"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "wait", "long": "long"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "osten", "size": "chest"},
        {"id": "e4", "do": "look", "who": "osten", "at": "hans"},
        {"id": "e5", "do": "say", "who": "osten", "text": "三を、足で教えてくれ。"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "shot": "the-hat"},
        {"id": "e7", "do": "act", "what": "hans", "how": "tap", "times": 3, "asks": "osten"} ] },
      { "id": "b4", "events": [
        {"id": "e8", "do": "shot", "on": "grete", "size": "chest"},
        {"id": "e9", "do": "look", "who": "grete", "at": "hans"},
        {"id": "e10", "do": "say", "who": "grete", "text": "ほんとうに、三回よ。"} ] } ] }] }
```

<!-- 確かめた版 2-857cb8 -->
