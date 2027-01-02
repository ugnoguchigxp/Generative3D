# 1980年代の手持ちビデオカメラ（録画機）

こげ茶の箱に灰色の取っ手、丸いレンズの筒、のぞき口、赤いボタンが付いた、昔の録画機。
長さ28 cmで、片手で取っ手を持ち、片目に当ててのぞく。簡素な絵柄。

- 使える所: JSON の台本
- 別名: ビデオカメラ、カメラ、撮影機、録画、8ミリ、ハンディカム、撮影、記録映像、研究の撮影、昭和の機械、camcorder、video camera、video recorder
- 向く: 研究者が船橋で働く人を撮る場面。片手の録画機をのぞく場面
- 向かない: 写真を一枚撮る写真機の場面。代わりは `works/horse-in-motion/plate-camera`
- 置き方: 人の手に持たせて始める。作品では `stages/ship-bridge`（値 kind を iwo-jima）の `bridge-port` の人
- 撮り方: のぞく人の胸までの寄りは目が隠れる。膝までの寄りは横顔と録画機が見える
- 近い物: 目に当ててのぞく管は `props/sighttube`

研究者が録画機をのぞいて、働く人を撮る台本。このまま動く。

```json
{ "format": 2, "title": "録画する", "seed": 1,
  "stages": {"bridge":{"name":"船橋","like":"ship-bridge","values":{"kind":"iwo-jima","shore":"harbour","motion":"underway"}}},
  "cast": [{"id":"chief","name":"班長","person":{"seed":7103,"sex":1,"age":44,"costume":"work.guard"}},{"id":"kei","name":"研究者","person":{"seed":7107,"sex":1,"age":36,"costume":"today.preppy"}}],
  "props": [{"id":"camera","name":"録画機","prop":"camcorder"}],
  "scenes": [{ "id": "s1", "title": "録画する", "stage": "bridge", "time": "day", "seen": "as-film",
    "begins": {"at":{"chief":"bridge-chart","kei":"bridge-port","camera":"kei"},"faces":{"kei":"chief","chief":"kei"}},
    "beats": [
      { "id": "b1", "events": [
        {"id":"e1","do":"shot","on":"kei","size":"chest"},
        {"id":"e2","do":"use","who":"kei","what":"camera","how":"peep"},
        {"id":"e3","do":"narrate","text":"働くようすを、録画しています。"} ] },
      { "id": "b2", "events": [
        {"id":"e4","do":"shot","on":"kei","size":"knees"},
        {"id":"e5","do":"use","who":"kei","what":"camera","how":"peep"},
        {"id":"e6","do":"narrate","text":"あとで、見直すためです。"} ] } ] }] }
```

<!-- 確かめた版 1-a7f50c -->
