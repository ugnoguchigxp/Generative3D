# 机の上の港の海図（鉛筆で書きこめる地図）

白い縁の紙に、両岸の砂色の陸、中央の青い水路、小さな赤い印と濃い色のぎざぎざの印が描かれた平らな地図。
幅56 cm、奥行き40 cmの机の上の大きさ。船の位置を調べる話のために作った、簡素な絵柄。

- 使える所: JSON の台本
- 別名: 地図、海図、港の地図、航海図、水路図、机の上の地図、船の位置をかく紙、作戦の地図、チャート、現在地をかく地図、nautical chart、sea chart、harbour map
- 向く: 船橋で班長が海図に鉛筆で線を引く場面。港の形を地図で見せる場面
- 向かない: 手に持って運ぶ、丸めて広げる場面。線が一本ずつ引かれる図は `props/fixchart`
- 置き方: `stages/ship-bridge`（値 kind を iwo-jima）の `bridge-chart`。人の向こう側が地図の上になる
- 撮り方: 海図台越しの `across-chart` は人の手元が見える。地図を狙った `back` の胸までの寄りは港の形が読める
- 注意: 海図台の赤い曲線と方眼の紙は舞台の物で、この地図には付いていない
- 近い物: 船の印が並ぶ海の地図は `props/seachart`

船橋で班長が海の地図に鉛筆でかく台本。このまま動く。

```json
{ "format": 2, "title": "地図にかく", "seed": 1,
  "stages": {"bridge":{"name":"船橋","like":"ship-bridge","values":{"kind":"iwo-jima","shore":"harbour","motion":"underway"}}},
  "cast": [{"id":"chief","name":"班長","person":{"seed":7103,"sex":1,"age":44,"costume":"work.guard"}}],
  "props": [{"id":"chart","name":"海の地図","prop":"tablechart"},{"id":"pencil","name":"鉛筆","prop":"pen","values":{"like":"pencil"}}],
  "scenes": [{ "id": "s1", "title": "地図にかく", "stage": "bridge", "time": "day", "seen": "as-film",
    "begins": {"at":{"chief":"bridge-chart","chart":"bridge-chart","pencil":"chief"},"faces":{"chief":"chart"}},
    "beats": [
      { "id": "b1", "events": [
        {"id":"e1","do":"shot","shot":"across-chart"},
        {"id":"e2","do":"use","who":"chief","what":"pencil","how":"write","on":"chart","grip":"tripod"},
        {"id":"e3","do":"narrate","text":"今の場所を、地図にかきます。"} ] },
      { "id": "b2", "events": [
        {"id":"e4","do":"shot","on":"chart","size":"chest","from":"back"},
        {"id":"e5","do":"narrate","text":"港の形と、鉛筆の線。"},
        {"id":"e6","do":"wait","long":"long"} ] } ] }] }
```

<!-- 確かめた版 1-d9ab06 -->
