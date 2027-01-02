# 手に持つ小さな顕微鏡（レーウェンフックの一枚レンズの顕微鏡）

真鍮色の小さな板を二枚重ね、穴に小さなレンズを一つはめ、長いねじを下に付けた顕微鏡。片手でねじを持ち、目の前に立ててのぞく。
幅約18 cm（寝かせた長さ）。17世紀オランダのレーウェンフックの顕微鏡が元で、手と顔が映るよう実物より大きく長くしてある簡素な絵柄。

- 使える所: JSON の台本
- 別名: 顕微鏡、単レンズ顕微鏡、虫めがね、拡大鏡、レンズ、観察器具、真鍮の顕微鏡、レーウェンフック、microscope、magnifier、handheld lens、Leeuwenhoek、科学、研究、デルフトの顕微鏡
- 向く: 学者がレンズを目の前に立ててのぞき、何か見えたと言う場面、のぞいた後で大事にふところへしまう場面、次の人に手渡してのぞかせる場面
- 向かない: 台に据えてのぞく長い顕微鏡は `props/councilscope`。見えた中身は映らないので `props/lakeview` などで別に見せる
- 置き方: 人に持たせて始める。`stages/room`（机を無し、幅7、奥行き7）の `floor-middle` なら顔がはっきり映る
- 撮り方: のぞく所は向き `front` の接写。持っている所は膝までの寄り（胸までの寄りでは下端に来る）。横からの接写は顔の向こうに隠れる
- 時間: のぞくのは、その組の声が終わるまで。声が終わると下ろし、しまう動きは手元を見てふところへ入れる
- 近い物: 銀色の板の物は `props/silverlens`。拡大して手と腕ごと大きく見せる物は `props/lenshand`、台に立てた模型は `props/pinlens`

学者が顕微鏡をのぞき、ふところにしまう台本。このまま動く。

```json
{ "format": 2, "title": "手の顕微鏡をのぞく", "seed": 1,
  "stages": {"study": {"like": "room", "name": "部屋", "values": {"style": "western", "window": "casement", "windows": 1, "table": "four", "wide": 7, "deep": 7, "high": 3, "floorStuff": "oak-floor", "wallStuff": "cream-wall", "switch": "none"}}},
  "cast": [{"id": "sc", "name": "学者", "person": {"seed": 1632, "sex": 1, "age": 50, "portrait": true, "origin": {"white": 1}, "hair": {"kind": "mediumWaves", "hat": "none"}, "look": {"hair": "brown", "beard": "none"}, "wear": {"top": "shirtVest", "over": "surcoat", "overColour": "#8f6237", "bottom": "breeches", "bottomColour": "#4f4538", "shoes": "loafers", "tights": "white", "necklace": "cravat", "slung": "none", "glasses": "none", "watch": "none", "belt": "none", "shoulders": "none"}}}],
  "props": [{"id": "lens", "name": "顕微鏡", "prop": "handlens"}],
  "scenes": [{ "id": "s1", "title": "手の顕微鏡をのぞく", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"sc": "floor-middle", "lens": "sc"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "sc", "size": "knees", "from": "front"}, {"id": "e2", "do": "say", "who": "sc", "text": "小さなレンズが、一つだけ。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "sc", "size": "close", "from": "front"}, {"id": "e4", "do": "use", "who": "sc", "what": "lens", "how": "peep"}, {"id": "e5", "do": "say", "who": "sc", "text": "目を近づけて、のぞきます。"}] },
      { "id": "b3", "events": [{"id": "e6", "do": "shot", "on": "sc", "size": "knees", "from": "front"}, {"id": "e7", "do": "use", "who": "sc", "what": "lens", "how": "put-away"}, {"id": "e8", "do": "say", "who": "sc", "text": "大事に、ふところへ。"}] }] }] }
```

- 銀色にする: `props` の `prop` を `silverlens` にする

<!-- 確かめた版 1-0cd424 -->
