# 並木のある、いまの町の歩行者の商店街

れんが色の敷石の通りが奥へまっすぐ延び、両側に3階ほどの建物と街路樹、しま模様の日よけ、ベンチ、ごみ箱、植木鉢、いまの街灯が並ぶ。突き当たりの向こうに高いビルが見える。車は通らない。店先は暗い窓で、看板も品物も見えない。

- 使える所: JSON の台本
- 別名: 商店街、歩行者天国、歩道、ショッピングモール、駅前通り、並木道、街角、現代の街、都会の通り、アーケードの無い通り、shopping street、promenade、downtown
- 向く: 散歩の途中や友だちとの待ち合わせで落ち合って、連れ立って奥へ歩いて行く場面。町なかで偶然会った二人の立ち話
- 向かない: 看板や並んだ品物を見せる買い物の場面（店先は暗い窓だけ）。屋台のある通り沿いなら `stages/festival-square`
- 置き方: 待つ人は `mid-street`、遠くから来る人は `down-the-street` から `mid-street-beside`、去る二人は `further` と `further-beside`
- 人の後ろ: 胸までの寄りでは、暗い店先と街路樹。引きと `medium` では、通りの奥の建物
- 撮り方: 来る人は `wide` で全身が見える。奥へ歩くと背中だけになる。話す顔は胸までの寄り
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする。`winter` で葉が落ちる
- 近い物: 西部の町の大通りは `stages/frontier-street`


通りで待つ人のところへ友だちが来て、二人で奥へ歩いて行く台本。このまま動く。

```json
{ "format": 2, "title": "商店街の待ち合わせ", "seed": 1,
  "cast": [
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 26, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 28, "costume": "today.smart"}} ],
  "props": [],
  "scenes": [{ "id": "s1", "title": "商店街の待ち合わせ", "stage": "shopping-street", "time": "day", "seen": "as-film",
    "begins": { "at": {"ben": "mid-street", "ann": "down-the-street"} },
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "ann", "to": "mid-street-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "ben", "size": "chest"},
        {"id": "e4", "do": "look", "who": "ben", "at": "ann"},
        {"id": "e5", "do": "say", "who": "ben", "text": "こっちこっち。"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "ann", "size": "chest"},
        {"id": "e7", "do": "look", "who": "ann", "at": "ben"},
        {"id": "e8", "do": "say", "who": "ann", "text": "お待たせ。パン屋に寄ってた。"} ] },
      { "id": "b4", "events": [
        {"id": "e9", "do": "shot", "shot": "medium"},
        {"id": "e10", "do": "say", "who": "ben", "text": "じゃあ、行こうか。"} ] },
      { "id": "b5", "events": [
        {"id": "e11", "do": "shot", "shot": "wide"},
        {"id": "e12", "do": "walk", "who": "ben", "to": "further"},
        {"id": "e13", "do": "walk", "who": "ann", "to": "further-beside"} ] } ] }] }
```

<!-- 確かめた版 2-6e74ae -->
