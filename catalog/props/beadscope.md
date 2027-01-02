# 小さなレンズ一つの顕微鏡（ろうそくと水の球が付く学者の道具）

真鍮の支柱の上に黒い丸い板の小さなレンズがあり、下に細いガラス管。横にろうそくの灯、水を入れた丸いガラス球、コショウ水の器が並ぶ。
幅約60 cm、高さ約47 cmの机上の道具。17世紀ロンドンのロバート・フックが使い替えた顕微鏡の話が元で、形は作り物。

- 使える所: JSON の台本
- 別名: 顕微鏡、単レンズ顕微鏡、学者の顕微鏡、ガラス玉の顕微鏡、実験器具、観察器具、ろうそく、ガラス球、研究室、王立協会、フック、コショウ水、microscope、single-lens microscope、Hooke、science
- 向く: 学者が机に向かい、腰をかがめてレンズをのぞく場面、顕微鏡を替えたと語りながら道具を見せる場面
- 向かない: 手に持ってのぞく小さな顕微鏡は `props/handlens`。見えた中身は映らないので `props/pepperview` などで別に見せる
- 置き方: `stages/room`（table は four）の `behind-table` に置き、のぞく人は `inside-door` から `behind-table` へ歩く
- 撮り方: 道具だけなら胸までの寄り。のぞく所は、向き `side` の胸までの寄りで目がレンズに近づくのが見える
- 注意: 動かない。台本の `look-into` は人の側の動きで、顕微鏡は形も灯も変わらない
- 近い物: 革と真鍮の長い筒は `props/councilscope`。台に立てた金色の板の模型は `props/pinlens`

学者が机の顕微鏡へ歩み寄り、のぞく台本。このまま動く。

```json
{ "format": 2, "title": "顕微鏡をのぞく", "seed": 1,
  "stages": {"study": {"like": "room", "name": "部屋", "values": {"style": "western", "window": "casement", "windows": 1, "table": "four", "wide": 7, "deep": 7, "high": 3, "floorStuff": "oak-floor", "wallStuff": "cream-wall", "switch": "none"}}},
  "cast": [{"id": "sc", "name": "学者", "person": {"seed": 1632, "sex": 1, "age": 50, "portrait": true, "origin": {"white": 1}, "hair": {"kind": "mediumWaves", "hat": "none"}, "look": {"hair": "brown", "beard": "none"}, "wear": {"top": "shirtVest", "over": "surcoat", "overColour": "#8f6237", "bottom": "breeches", "bottomColour": "#4f4538", "shoes": "loafers", "tights": "white", "necklace": "cravat", "slung": "none", "glasses": "none", "watch": "none", "belt": "none", "shoulders": "none"}}}],
  "props": [{"id": "sco", "name": "顕微鏡", "prop": "beadscope"}],
  "scenes": [{ "id": "s1", "title": "顕微鏡をのぞく", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"sc": "inside-door", "sco": "behind-table"}, "faces": {"sc": "sco"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "sco", "size": "chest"}, {"id": "e2", "do": "narrate", "text": "よく見える顕微鏡に、かえました。"}, {"id": "e3", "do": "walk", "who": "sc", "to": "behind-table"}] },
      { "id": "b2", "events": [{"id": "e4", "do": "shot", "on": "sco", "size": "chest", "from": "side", "with": "sc"}, {"id": "e5", "do": "gesture", "who": "sc", "how": "look-into", "to": "sco"}, {"id": "e6", "do": "say", "who": "sc", "text": "さあ、どうでしょう。"}] }] }] }
```

- 正面から顔を映す: 二つ目の拍の `shot` を `on` が `sc`、向き `front` にする（道具は画面の下に一部だけ映る）

<!-- 確かめた版 1-4d3cdd -->
