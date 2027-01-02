# 積む石（両手で抱える大きさの石）

角の丸い、ごつごつした灰色の石が一つ（幅約30 cm、高さ約17 cm）。頭ほどの大きさで、両手で持ち上げて運び、地面に置ける。明るい砂の上では薄い茶色がかって見える。簡素な絵柄で、模様は無い。

- 使える所: JSON の台本
- 別名: 石、石積みの石、石垣の石、積み石、石ころ、岩、自然石、河原の石、石材、重い石、石を運ぶ、石を置く、stone、rock、field stone、building stone
- 向く: 旅の人が石を一つ抱えて来て、小屋を建てる場所に置く場面、道で石を拾う、運ぶ場面
- 向かない: 石を投げる場面。石を一つずつ積み上げて形ができる絵（`props/roadjars` の `builds` を使う）
- 置き方: `stages/sand-road` で、持つ人は `off-the-road-beside`。初めから持たせるには、石の置き場を持つ人にする
- 撮り方: 持つ姿は膝上か全身。胸までの寄りは石が下に切れる。置いた石は顔だけの寄りで上から撮ると大きく映る
- 近い物: すわる大きな石は `props/sitstone`。石を積んだおはかは `props/cairn`

旅の人が石を抱えて来て置く台本。

```json
{ "format": 2, "title": "石を置く", "seed": 1,
  "cast": [{"id": "yona", "name": "ヨナ", "person": {"seed": 8101, "sex": 1, "age": 31, "costume": "ancient.traveller", "wear": {"slung": "none"}, "hair": {"hat": "none"}}}],
  "props": [{"id": "stone", "name": "積む石", "prop": "fieldstone"}],
  "scenes": [{"id": "s1", "title": "石を置く", "stage": "sand-road", "time": "morning", "seen": "as-film", "begins": {"at": {"yona": "off-the-road-beside", "stone": "yona"}, "faces": {"yona": "road-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "yona", "size": "whole", "from": "front", "with": "stone"}, {"id": "e2", "do": "say", "who": "yona", "text": "まず、この石を置こう。"}, {"id": "e3", "do": "putDown", "who": "yona", "what": "stone"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "stone", "size": "close", "height": "high"}, {"id": "e5", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "yona", "size": "knees", "from": "front", "with": "stone"}, {"id": "e7", "do": "say", "who": "yona", "text": "次の石を、さがそう。"}]}] }] }
```

- 石の小屋を建てる: `props` に `roadjars`（`does` は `builds`、置き場は `off-the-road`）を足し、b3 で `comeOpen` する

<!-- 確かめた版 1-04cab2 -->
