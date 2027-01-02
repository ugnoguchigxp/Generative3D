# 家電（テレビ・電子レンジ・オーブントースター・コーヒーメーカー・スピーカー）

いまの家の家電を一つ置く。値 `kind` で選び、初めは脚の付いた黒い薄型テレビ（幅1.1 m）。画面は消えている。

- 使える所: JSON の台本
- 別名: 家電、電化製品、テレビ、電子レンジ、レンジ、オーブントースター、トースター、コーヒーメーカー、スピーカー、television、microwave、toaster oven、coffee maker、loudspeaker
- 向く: 台所の食卓や調理台に電子レンジやコーヒーメーカーを置き、人がそれを話題にする場面
- 向かない: 電源を入れる、扉を開ける、温める、入れる、持ち運ぶ場面。置くだけ
- 向かない: 画面に文字や図を映すなら `props/bigscreen`。扉の開く冷蔵庫は `props/fridge`
- 置き方: `stages/kitchen` の `table-middle` や `counter-left`。テレビは部屋の床（`floor-middle`）
- 置き方: 向く先を書くと、表がそちらを向く
- 撮り方: 人と一緒なら膝上、物だけなら胸までの寄り

| `kind` | 姿 |
| --- | --- |
| `television`（初め） | テレビ。脚の付いた薄い黒の画面 |
| `microwave` | 電子レンジ。白い箱に黒い窓の扉 |
| `toaster-oven` | オーブントースター。白い小型の箱に窓とつまみ |
| `coffee-maker` | コーヒーメーカー。黒い本体にガラスのポット |
| `loudspeaker` | スピーカー。手のひらほどの黒い筒 |

台所の食卓に電子レンジを置き、人が紹介する台本。このまま動く。

```json
{ "format": 2, "title": "台所の電子レンジ", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "it", "name": "電子レンジ", "prop": "appliance", "values": {"kind": "microwave"}}],
  "scenes": [{ "id": "s1", "title": "台所の電子レンジ", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "dining", "it": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees", "with": "it"}, {"id": "e2", "do": "say", "who": "ann", "text": "新しい電子レンジが来ました。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "chest"}, {"id": "e4", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-c73934 -->
