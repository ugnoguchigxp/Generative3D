# ギャラルホルン（見張り役が合図に吹く角笛）

白い角が大きく反り、太い開口部には茶色の帯と金色の組紐が巻いてある。長さ約65 cm。片手で持ち上げ、細いほうを口に当てて吹き、下ろす。

- 使える所: JSON の台本
- 別名: 角笛、つのぶえ、ギャラルホルン、ギャッラルホルン、ヘイムダルの角笛、北欧神話の神具、吹奏楽器、警報、集合の合図、Gjallarhorn、horn
- 向く: 北欧神話のヘイムダルが角笛を吹いて警告する場面、門番が仲間を呼ぶ場面
- 向かない: 音を聞いて笛の種類を当てる場面。吹く動作に音は付かない
- 置き方: 持つ人を `stages/stone-town` の `centre` に置いて角笛を持たせる。地面に置くと横になる
- 撮り方: 人を横からひざまで撮ると、口から広い端まで反る形が入る。胸まで寄ると広い端が切れやすい
- 近い物: 飲み口の広い角杯は `props/drinking-horn`

`long` は長さ、`wide` は太い端の口径、`curl` は反り。`stuff` は本体の色、`metal` は口金の色を変える。

見張りが角笛を吹く台本。このまま動く。

```json
{ "format": 2, "title": "見張りが角笛を吹く", "seed": 1,
  "cast": [{ "id": "ann", "name": "アン", "person": { "seed": 1, "sex": 0, "age": 30 } }],
  "props": [{ "id": "it", "name": "角笛", "prop": "gjallarhorn" }],
  "scenes": [{ "id": "s1", "title": "見張りが角笛を吹く", "stage": "stone-town", "time": "day", "seen": "as-film", "begins": { "at": { "ann": "centre", "it": "ann" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "ann", "size": "knees" }, { "id": "e2", "do": "wait", "long": "long" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "ann", "from": "side", "size": "knees" }, { "id": "e4", "do": "use", "who": "ann", "what": "it", "how": "blow" }] }] }] }
```

<!-- 確かめた版 1-b979c0 -->
