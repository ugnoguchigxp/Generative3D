# 置いて見せる楽器（ギター・バイオリン・フルート・トランペット・太鼓）

楽器を一つ、立てるか寝かせて置く。値 `kind` で選び、初めはアコースティックギター（高さ約1 m）。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 楽器、ギター、バイオリン、ヴァイオリン、フルート、横笛、トランペット、太鼓、ドラム、小太鼓、和太鼓、guitar、violin、flute、trumpet、drum、taiko
- 向く: 机の上の楽器を見せて名前を教える場面、音楽室や楽器の紹介
- 向かない: 持つ、弾く、吹く、たたく、音が鳴る場面。置くだけ
- 向かない: 鍵盤楽器は `props/grand-piano`
- 置き方: 小さい楽器は `stages/room` の `table-middle`。ギターと和太鼓は床の `floor-middle`
- 撮り方: 人と一緒なら膝上、楽器だけなら胸までの寄り

| `kind` | 姿 |
| --- | --- |
| `guitar`（初め） | ギター。木の胴を立てて置く |
| `violin` | バイオリン（ヴァイオリン）。立てた本体の横に弓が立つ |
| `flute` | フルート（横笛）。寝かせた細い暗い銀色の管 |
| `trumpet` | トランペット。寝かせたくすんだ金色の管 |
| `drum` | 太鼓（ドラム）。上にばち2本を交差させて載せた小太鼓 |
| `taiko` | 和太鼓。赤い木の台に載った大きな太鼓。高さ約1 m |

部屋の机にバイオリンを置き、人が名前を教える台本。このまま動く。

```json
{ "format": 2, "title": "机の上のバイオリン", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room"}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "it", "name": "バイオリン", "prop": "instrument", "values": {"kind": "violin"}}],
  "scenes": [{ "id": "s1", "title": "机の上のバイオリン", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "behind-table", "it": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees", "with": "it"}, {"id": "e2", "do": "say", "who": "ann", "text": "これがバイオリンです。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "chest"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-8f7f84 -->
