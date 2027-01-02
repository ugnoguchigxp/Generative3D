# 寺の庭の、まっすぐな竹林の道

高い竹の林を、踏み固めた土の道がまっすぐ抜ける。道の両側に低い竹の柵があり、先には瓦屋根の門と遠い山が見える。日本の寺の庭を思わせる景色。

- 使える所: JSON の台本
- 別名: 竹林、竹やぶ、竹藪、竹の小径、竹の道、竹垣の道、寺の参道、嵯峨野の竹林、和風の小道、bamboo grove、bamboo path
- 向く: 師と弟子が寺の帰りに、歩いてから立ち止まって話す場面。旅の人が、静かな竹の道をひとりで進む場面
- 向かない: 竹の間へ分け入る場面（立ち位置は一本道の上だけ）。山の尾根の道は `stages/mountain-trail`
- 置き方: `grove-start` と `grove-start-beside` から出て、`grove-middle` と `grove-middle-beside` で話す。道の終わりは `grove-end`
- 値: 人をよける必要が無ければ、舞台の値 `walk` を `straight` にして道をまっすぐ歩かせる
- 人の後ろ: 立ち止まって話す2人の後ろは、竹の幹と柵。桜の花がのぞく向きもある
- 撮り方: 歩く2人は、片方を横から撮る全身の寄りで両方入る。話す顔は、その人への胸までの寄り
- 注意: 道の先や手前から見る引きでは、まっすぐ歩く2人が前後に重なる
- 近い物: 石の橋と池がある寺の庭は `stages/garden-pond`

先生と弟子が竹の道を歩き、中ほどで言葉を交わす台本。このまま動く。

```json
{ "format": 2, "title": "竹林の帰り道", "seed": 1,
  "stages": {"grove": {"name": "竹林の道", "like": "bamboo-path", "values": {"walk": "straight"}}},
  "cast": [{"id": "sen", "name": "先生", "person": {"seed": 2, "sex": 1, "age": 50, "costume": "oldJapan.townsman"}},
    {"id": "mio", "name": "弟子", "person": {"seed": 1, "sex": 0, "age": 22, "costume": "oldJapan.villager"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "竹林の道", "stage": "grove", "time": "day", "seen": "as-film", "begins": {"at": {"sen": "grove-start", "mio": "grove-start-beside"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "sen", "size": "whole", "from": "side"},
        {"id": "e2", "do": "walk", "who": "sen", "to": "grove-middle"},
        {"id": "e3", "do": "walk", "who": "mio", "to": "grove-middle-beside"}] },
      { "id": "b2", "events": [{"id": "e4", "do": "shot", "on": "sen", "size": "chest"},
        {"id": "e5", "do": "look", "who": "sen", "at": "mio"},
        {"id": "e6", "do": "look", "who": "mio", "at": "sen"},
        {"id": "e7", "do": "say", "who": "sen", "text": "竹の音が、よく聞こえるね。"}] },
      { "id": "b3", "events": [{"id": "e8", "do": "shot", "on": "mio", "size": "chest"},
        {"id": "e9", "do": "say", "who": "mio", "text": "風が出てきましたね。"}] }] }] }
```

<!-- 確かめた版 1-8150b2 -->
