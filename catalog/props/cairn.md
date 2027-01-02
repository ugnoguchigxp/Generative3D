# 石を積んだおはか（砂の道の墓、積み石の塚）

灰色の角ばった石を大人の膝の下ほどの高さに積み、平たい石を一つ載せた塚。幅は約0.9 m。
青い帯の入った素焼きの水がめのかけらが一枚、立てかけてある。古い中東の砂の道の話「一人分の水」のための作り物で、簡素な絵柄。

- 使える所: JSON の台本
- 別名: お墓、おはか、墓、墓参り、弔い、埋葬、砂漠の墓、memorial、墓石、石積み、積み石、ケルン、塚、供養塔、野の墓、墓標、弔いの石、grave、tomb、cairn、burial mound、stone pile
- 向く: 砂の道で亡くなった人のおはかの前にひざまずいて祈る場面、目元に手を当てて泣く場面、そばの石に腰かけてしのぶ場面
- 向かない: 名前を刻んだ墓石や十字架の並ぶ墓地（刻字も十字架も無い）。穴を掘って埋める場面は `props/dughole`
- 置き方: `stages/sand-road` で、人は `road-middle`、これは `road-middle-beside`。人の向き先をこれにする。持ち運べない
- 撮り方: 向きを指定しない膝・胸までの寄りで全体とかけらが入る。接写は裾が切れる。人と一緒なら全身
- 注意: かけらは片側だけに付く。回り込む向きの寄りでは見えなくなることがある
- 近い物: 石の小屋に水がめ二つを置いた物は `props/roadjars`、腰かける一つの岩は `props/sitstone`

人がおはかの前でひざまずいて礼を言う台本。このまま動く。

```json
{ "format": 2, "title": "おはかに祈る", "seed": 1,
  "cast": [{"id": "yo", "name": "ヨナ", "person": {"seed": 8101, "sex": 1, "age": 31, "costume": "ancient.traveller", "blend": "middleEastern", "hair": {"hat": "none", "kind": "curly"}, "look": {"hair": "brown", "beard": "none"}}}],
  "props": [{"id": "grave", "name": "おはか", "prop": "cairn"}],
  "scenes": [{ "id": "s1", "title": "おはかに祈る", "stage": "sand-road", "time": "evening", "seen": "as-film", "begins": {"at": {"yo": "road-middle", "grave": "road-middle-beside"}, "faces": {"yo": "grave"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "yo", "size": "whole", "with": "grave", "from": "front"}, {"id": "e2", "do": "look", "who": "yo", "at": "grave"}, {"id": "e3", "do": "say", "who": "yo", "text": "ここに、ねむってくれ。"}] },
      { "id": "b2", "events": [{"id": "e4", "do": "shot", "on": "yo", "size": "whole", "with": "grave", "from": "front"}, {"id": "e5", "do": "gesture", "who": "yo", "how": "kneel"}, {"id": "e6", "do": "say", "who": "yo", "text": "水を、ありがとう。"}] },
      { "id": "b3", "events": [{"id": "e7", "do": "shot", "on": "grave", "size": "chest"}, {"id": "e8", "do": "wait", "long": "long"}] }] }] }
```

- 泣く場面にする: 二つ目の拍の `kneel` を `weep` にする

<!-- 確かめた版 1-a2fbd2 -->
