# ルーン文字が並ぶ石板と木札

横長の板に六つの角ばった文字が浮き出す。初めは幅約29 cmの灰色の石に濃い色の文字。両手で持ち上げて見せられる。

- 使える所: JSON の台本
- 別名: ルーン文字、ルーン石、ルーンの石板、ルーンの木札、石板、石版、木札、刻印、碑文、銘板、北欧神話、オーディン、runes、rune tablet
- 向く: 広場で石板を拾い、刻まれた文字を見せる場面
- 向かない: 文を自由に書き換える場面。掲示する文字を選ぶときは `props/board`
- 置き方: `stages/stone-town` の `centre` に板と拾う人を置く。文字のある面が上
- 撮り方: 拾うときは人と板を全身で、見せるときは人を胸まで寄って撮ると一行が見える
- 近い物: 紙を両手で見せるなら `props/letter`

`wide` は幅、`stuff` は石の `granite`、明るい木の `beech`、濃い木の `walnut`。`ink` は文字の色。字並びは固定で、特定の文意を持たせていない。

石板を拾い、文字を見せる台本。このまま動く。

```json
{ "format": 2, "title": "石板を拾い、文字を見せる", "seed": 1,
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } }],
  "props": [{ "id": "it", "name": "石板", "prop": "rune-tablet" }],
  "scenes": [{ "id": "s1", "title": "石板を拾い、文字を見せる", "stage": "stone-town", "time": "day", "seen": "as-film", "begins": { "at": { "ann": "centre", "it": "centre" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "ann", "with": "it", "size": "whole" }, { "id": "e2", "do": "pickUp", "who": "ann", "what": "it" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "ann", "size": "chest" }, { "id": "e4", "do": "use", "who": "ann", "what": "it", "how": "show" }] }] }] }
```

<!-- 確かめた版 1-e8564e -->
