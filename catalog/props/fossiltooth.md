# 大きな歯の化石（石の台に載った一本の歯）

小さな台の上に、先のとがった大きな歯が一本立つ。表には縦の筋が何本も入り、裏はなめらか。白っぽい簡素な絵柄で、高さは約18 cm。1820年代のイギリスで調べられた恐竜の歯の話のための模型で、形は簡略。

- 使える所: JSON の台本
- 別名: 歯の化石、化石の歯、大きな歯、化石、歯、恐竜の歯、恐竜の化石、イグアノドンの歯、古生物の標本、出土品、発掘品、謎の歯、マンテル、fossil tooth、dinosaur tooth、fossil
- 向く: 昔の医者や学者が、岩から出た歯を両手に持ち、何の歯かと人に尋ねる場面。床に置いた歯を寄りで映す画
- 向かない: 口に生えた歯や、歯が抜ける場面（台に載った一本の標本）
- 置き方: `stages/room`（机を無し、値 table を none）の `floor-middle`、人は `floor-middle-beside`。手に持って始めるなら、場面の初めに人に持たせる
- 撮り方: 床の歯は膝まで・胸まで・接写の寄りで形が分かり、全身では小さい。手に持つと指が歯を隠すので、接写を入れる
- 近い物: `props/iguanatooth` は、小さな歯が並ぶあご。この歯と比べる相手

昔の医者が化石の歯を両手に持って見せる台本。このまま動く。

```json
{ "format": 2, "title": "化石の歯を見せる", "seed": 1,
  "stages": {"heya": {"name": "書斎", "like": "room", "values": {"table": "none"}}},
  "cast": [{"id": "man", "name": "医者", "person": {"seed": 1, "sex": 1, "age": 40, "costume": "gaslight.gentleman"}}],
  "props": [{"id": "it", "name": "歯の化石", "prop": "fossiltooth"}],
  "scenes": [{"id": "s1", "title": "場面", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"man": "floor-middle", "it": "man"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "man", "size": "knees"},
      {"id": "e2", "do": "say", "who": "man", "text": "岩の中から、大きな歯が出ました。"}] },
    { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "close"},
      {"id": "e4", "do": "wait", "long": "long"}] },
    { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "man", "size": "knees"},
      {"id": "e6", "do": "say", "who": "man", "text": "いったい、何の歯でしょう。"}] } ] }] }
```

<!-- 確かめた版 1-f86a01 -->
