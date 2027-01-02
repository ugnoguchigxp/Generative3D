# 片手で持つ抜き身の刀と剣（斬る・受ける）

鞘に入っていない刀で、柄は紺、刃は灰色。初めは反った片刃で丸い鍔、値でまっすぐな両刃の剣にもなる。
長さは約95 cm。面の平らな簡素な絵柄で、日本の侍にも昔話の剣士にも使える。

- 使える所: JSON の台本
- 別名: 抜き身、日本刀、太刀、剣、直剣、つるぎ、両刃の剣、欠けた刀、真剣、武器、刃物、sword、katana、blade、weapon、北欧神話の神具、フレイの魔法の剣、フレイの剣、Freyr
- 向く: 二人が構えて向き合い、一方が斬りかかって他方が受ける稽古、決闘、戦いの場面。欠けた刃を寄って見せる場面
- 向かない: 鞘から抜く場面や、鞘に納める場面（鞘は無い）。斬られた傷や血を見せる場面（刃は体の手前で止まる）
- 置き方: `stages/bamboo-path` の `grove-middle` と `grove-middle-beside` に二人を立たせ、それぞれの手に持たせて始める
- 撮り方: 立ち合いは二人の全身で、顔と両方の刃が入る。受ける瞬間は、腕が顔にかかることがある
- 撮り方: 床の刀は、部屋で物を狙った胸までの寄りなら、柄から切っ先まで入る。引きでは細い線になる
- 時間: 斬るのは2.5秒、受けるのは2.1秒。構えは台詞の終わりまで。打つ人は踏み込んで、終わると元の所へ戻る
- 注意: 斬ると受けるは同じ拍に書くと、当たる時に受けが間に合う
- 近い物: 両手のひらに寝かせて授ける刀は `props/sword`、腰に差して抜かない剣は `props/scabbard`

| 値 | 姿 |
| --- | --- |
| `blade`: `curved` | 反った片刃。鍔は丸い |
| `blade`: `straight` | まっすぐな両刃。鍔は横に張る |
| `hilt` の `freyr` | 片手で振るフレイの剣。鍔が刃の方へ反り、柄頭に飾りが巻き付く。`blade` を `straight`、`metal` を `gold` にする。通常の鍔は `plain` |
| `edge`: `chipped` | 刃の中ほどに大きな欠け。置いて寄ると見える。立ち合いの間は見えにくい |

値 `long` は全長（0.5〜1 m）。`metal` は鍔と柄頭の色だけで、`gold` と `brass` は黄土色。

弟子が師匠に斬りかかり、師匠が受ける台本。このまま動く。

```json
{ "format": 2, "title": "一太刀を受ける", "seed": 1,
  "cast": [
    {"id":"ken","name":"剣士","person":{"seed":4,"sex":1,"age":28,"costume":"oldJapan.samurai"}},
    {"id":"sen","name":"師匠","person":{"seed":3,"sex":1,"age":60,"costume":"oldJapan.samurai"}}],
  "props": [
    {"id":"mine","name":"弟子の刀","prop":"blade"},
    {"id":"his","name":"師匠の刀","prop":"blade"}],
  "scenes": [{ "id": "s1", "title": "一太刀を受ける", "stage": "bamboo-path", "time": "day", "seen": "as-film",
    "begins": {"at":{"ken":"grove-middle","sen":"grove-middle-beside","mine":"ken","his":"sen"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"ken","with":"sen","size":"whole"},{"id":"e1-1","do":"use","who":"ken","what":"mine","how":"ready","on":"sen"},{"id":"e1-2","do":"use","who":"sen","what":"his","how":"ready","on":"ken"},{"id":"e1-3","do":"say","who":"sen","text":"打ってこい。"}] },
      { "id": "b2", "events": [{"id":"e2-0","do":"shot","on":"ken","with":"sen","size":"whole"},{"id":"e2-1","do":"use","who":"ken","what":"mine","how":"slash","on":"sen"},{"id":"e2-2","do":"use","who":"sen","what":"his","how":"parry","on":"ken"}] },
      { "id": "b3", "events": [{"id":"e3-0","do":"shot","on":"sen","size":"chest"},{"id":"e3-1","do":"say","who":"sen","text":"まだ浅いな。"}] }] }] }
```

- 昔話の剣にする: `mine` に `"values": { "blade": "straight", "metal": "gold" }` を足す
- 刃を欠けさせる: `his` に `"values": { "edge": "chipped" }` を足す。立ち合いの画では欠けが見えないので、見せるには部屋の床に置いて胸までの寄りで撮る

<!-- 確かめた版 1-3bf996 -->
