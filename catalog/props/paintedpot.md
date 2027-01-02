# 台の上の、黒い絵が描かれた大きな赤い壺

石の台に、赤土色の胴と黒い口・持ち手の大きな壺が載る。胴の片側に黒い絵があり、裏側は線だけ。台を含めて高さ1.85 m。
古代ギリシアの黒い絵の壺をまねた簡素な作り物。

- 使える所: JSON の台本
- 別名: 壺、大壺、陶器、甕、アンフォラ、ギリシアの壺、黒絵の壺、古代の壺、博物館の展示、絵のある壺、ライオンの壺、病人の壺、猟師の壺、vase、amphora、Greek pottery
- 向く: 古代の広場で、壺の絵を順に大きく見せながら語る場面
- 向かない: 壺を持ち運ぶ、中に物を入れる場面。持てる素焼きの水がめは `props/waterjar`
- 置き方: `stages/stone-town`（値 town を none）の `centre` に置き、人は `left`
- 撮り方: 引きと膝までは壺と台が入る。胸までは壺の上が切れるが絵は入る。接写は下の波だけになる

| 値 `painted` | 黒い絵 |
| --- | --- |
| `sea` | あらしの海の帆船と人 |
| `sick` | 寝台の病人と付き添う人 |
| `poor` | 空の財布を持つ人と空のかめ |
| `boar` | イノシシ |
| `lion` | ライオン |
| `heals` | 治す人と、寝る・起きる・歩く三つの姿。「昔」「今」「これから」の字 |
| `hunter` | 槍の猟師と足あとを追う犬 |

アンが壺の前で話し、壺に寄る台本。このまま動く。

```json
{ "format": 2, "title": "絵の壺", "seed": 1,
  "stages": {"square": {"name": "広場", "like": "stone-town", "values": {"town": "none", "centre": "none"}}},
  "cast": [
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "pot", "name": "壺", "prop": "paintedpot"}],
  "scenes": [
    { "id": "s1", "title": "壺の絵", "stage": "square", "time": "day", "seen": "as-film",
      "begins": {"at": {"ann": "left", "pot": "centre"}, "faces": {}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "pot", "size": "whole", "with": "ann"},
          {"id": "e2", "do": "say", "who": "ann", "text": "大きな壺に、黒い絵がかいてあります。"},
          {"id": "e3", "do": "wait", "long": "long"}] },
        { "id": "b2", "events": [
          {"id": "e4", "do": "shot", "on": "pot", "size": "chest", "how": "push-in"},
          {"id": "e5", "do": "wait", "long": "long"}] } ] }] }
```

- ライオンの絵にする: `pot` の `values` を `{ "painted": "lion" }` にする

<!-- 確かめた版 1-4c062c -->
