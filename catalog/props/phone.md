# 電話（耳に当てて話す携帯電話と、家の電話の子機）

初めの値は、画面が暗い平らな黒い板で、長さ約16 cm。値で、両端がふくらむ丸みのある子機の形にもなる。
片手で体の前に持ち、話すときは耳に当てる。簡素な絵柄の今の物で、画面に絵は出ない。

- 使える所: JSON の台本
- 別名: 電話、携帯電話、携帯、スマホ、電話機、子機、通話、電話をかける、会社、自宅、phone、mobile phone、telephone、call
- 向く: 会社員が帰宅を知らせる電話をする場面。懐から出して話し、またしまう場面
- 向かない: 光る画面を客に見せる場面（`props/smartphone`）
- 置き方: `stages/room`（机を無し（値 table を none）、幅8・奥行き7）の `floor-middle` で、人に初めから持たせる
- 撮り方: 人を狙う胸までの寄り。顔と耳元の手が入る。耳に当てる間、電話は手に隠れて小さい
- 時間: 耳に当てるのは台詞の終わりまでで、その後は手を胸の前に下ろす
- 注意: 長い髪の人は、耳に当てた手と電話が髪に隠れる
- 近い物: `props/receiver` は事務所の電話機とコードでつながる受話器

| 値 `like` | 姿 |
| --- | --- |
| `screen` | 角の丸い平らな板 |
| `handset` | 短い棒形で、両端がふくらむ |

値 `stuff` は色。`dark-plastic` は黒、`white-plastic` は白、`blue-plastic` は紺で、白と紺は角に黒い四角が見える。値 `long`（0.13〜0.2）は長さ。

男が電話で帰りを知らせる台本。このまま動く。

```json
{ "format": 2, "title": "電話をかける", "seed": 1,
  "stages": {"heya":{"name":"部屋","like":"room","values":{"table":"none","wide":8,"deep":7}}},
  "cast": [{"id":"ann","name":"健一","person":{"seed":5,"sex":1,"age":38,"costume":"today.office"}}],
  "props": [{"id":"tel","name":"電話","prop":"phone"}],
  "scenes": [{ "id": "s1", "title": "電話をかける", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at":{"ann":"floor-middle","tel":"ann"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"ann","size":"chest"},{"id":"e1-1","do":"use","who":"ann","what":"tel","how":"call"},{"id":"e1-2","do":"say","who":"ann","text":"もしもし。今から帰ります。"}] }] }] }
```

- 子機の形にする: `tel` に `"values": { "like": "handset" }` を足す
- 白にする: `tel` に `"values": { "stuff": "white-plastic" }` を足す

<!-- 確かめた版 1-c12e17 -->
