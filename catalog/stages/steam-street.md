# 蒸気と歯車の街の、石畳の商店街

石を敷いた通りの両側に、時計や瓶を並べた店の窓とガス灯が並ぶ。通りの先には赤い鉄の橋と丸屋根の塔、反対の端には石の大きなアーチがある。昔のヨーロッパ風の作り物の街。

- 使える所: JSON の台本
- 別名: 蒸気の街、スチームパンク、商店街、石畳の通り、ガス灯の通り、時計屋の通り、昔の街並み、ヨーロッパの旧市街、steampunk、Victorian street
- 向く: 紳士と婦人が店の並ぶ通りを並んで歩く場面。発明の時代の町で、店の前に立ち止まって相談する場面
- 向かない: いまの町の商店街（代わりは `stages/shopping-street`。並木のある通り）
- 置き方: `shops-start` と `shops-start-beside` から出て、`shops-middle` と `shops-middle-beside` で話す。通りの終わりは `shops-end`
- 人の後ろ: 立ち止まった人の後ろは、店の窓と扉、植木の鉢。横を向いた相手の肩越しに撮れる
- 撮り方: 歩く2人は、片方を横から撮る全身の寄りで入った。話す顔は胸までの寄り。引きでは人がごく小さくなる

紳士と婦人が通りを歩き、中ほどで相談して、また歩く台本。このまま動く。

```json
{ "format": 2, "title": "商店街の散歩", "seed": 1,
  "cast": [{"id": "art", "name": "紳士", "person": {"seed": 2, "sex": 1, "age": 45, "costume": "gaslight.gentleman"}},
    {"id": "eda", "name": "婦人", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "gaslight.lady"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "商店街", "stage": "steam-street", "time": "day", "seen": "as-film", "begins": {"at": {"art": "shops-start", "eda": "shops-start-beside"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "art", "size": "whole", "from": "side"},
        {"id": "e2", "do": "walk", "who": "art", "to": "shops-middle"},
        {"id": "e3", "do": "walk", "who": "eda", "to": "shops-middle-beside"}] },
      { "id": "b2", "events": [{"id": "e4", "do": "shot", "on": "eda", "size": "chest"},
        {"id": "e5", "do": "look", "who": "eda", "at": "art"},
        {"id": "e6", "do": "look", "who": "art", "at": "eda"},
        {"id": "e7", "do": "say", "who": "eda", "text": "新しい時計屋は、この先ですって。"}] },
      { "id": "b3", "events": [{"id": "e8", "do": "shot", "on": "art", "size": "chest"},
        {"id": "e9", "do": "say", "who": "art", "text": "では、行ってみましょう。"}] },
      { "id": "b4", "events": [{"id": "e10", "do": "shot", "on": "eda", "size": "whole", "from": "side"},
        {"id": "e11", "do": "walk", "who": "art", "to": "shops-end"},
        {"id": "e12", "do": "walk", "who": "eda", "to": "shops-end-beside"}] }] }] }
```

<!-- 確かめた版 1-f81007 -->
