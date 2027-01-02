# 野営の物（たき火、つるしたなべ、テント）

石を丸く並べた中で、薪が炎を上げるたき火。三本の鉄の脚に、なべをつるした形と、前の開いた布のテントがある。
面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 焚き火、たき火、焚火、キャンプファイヤー、キャンプ、かがり火、野営地、野宿、鍋、三脚の鍋、天幕、テント、campfire、bonfire、tent、camp
- 向く: 山や森の野営、遊牧の民や兵の陣、昔話の夜の火
- 向かない: 部屋の中の暖炉やかまど
- 置き方: たき火は屋外の真ん中、テントは奥の左か右。人はたき火の左右に立つ
- 撮り方: 引きの絵で、火とテントの両方が入る
- 注意: 火は周りを照らさず、炎は動かない
- 近い物: 昔のかまどのある家は `stages/old-house`

| 値 `kind` | 姿 |
| --- | --- |
| `fire`（初め） | 石で囲んだたき火 |
| `pot` | 火の上に、三本の脚でつるしたなべ |
| `tent` | 前の開いた布のテント |

野営の台本。このまま動く。

```json
{ "format": 2, "title": "山の野営", "seed": 1,
  "stages": {"place": {"name": "野営地", "like": "log-yard", "set": {"laid": 2, "things": [
        {"id": "fire", "prop": "camp", "at": {"in": "middle"}},
        {"id": "tent", "prop": "camp", "values": {"kind": "tent"}, "at": {"in": "back-left"}}],
      "spots": [{"id": "left", "means": "話す人の所", "at": {"in": "left"}, "faces": {"to": "right"}},
        {"id": "right", "means": "聞く人の所", "at": {"in": "right"}, "faces": {"to": "left"}}]}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "野営地", "stage": "place", "time": "night", "seen": "as-film", "faced": true,
    "begins": {"at": {"ann": "left", "ben": "right"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e0", "do": "shot", "shot": "wide"}, {"id": "e1", "do": "say", "who": "ann", "text": "火のそばは暖かいですね。"}]}]}] }
```

<!-- 確かめた版 1-fb6db0 -->
