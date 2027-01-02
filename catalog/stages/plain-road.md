# 草の平野を抜ける、土の一本道

枯れかけた色の草の平野に、縁の不ぞろいな薄い土色の道がまっすぐ延びる。道ばたに石があり、遠くに緑の低い丘と青い空が見える。家も木も水も近くには無い。

- 使える所: JSON の台本
- 別名: 平野の道、草原の道、野原の一本道、街道、田舎道、古代の野道、戦の知らせの道、grassland road、country road、plain
- 向く: 伝令が走って来て、待つ人に知らせを告げる場面。戦や旅の途中で、二人が野の道に立って言葉を交わす場面
- 向かない: 砂漠（代わりは `stages/sand-road`）。町や森の中の道
- 置き方: 来る人は `road-start` から、待つ人は `road-middle-across` に立たせ、来る人の方を向かせる
- 人の後ろ: 胸までの寄りでは、丘と空、道ばたの石が入る
- 撮り方: 走る人は横から撮る全身の寄り、話す顔は胸までの寄りで入った
- 近い物: 畑の間の道は `stages/farmland`

伝令が走って来て、待つ長老に勝ちを告げる台本。このまま動く。

```json
{ "format": 2, "title": "知らせが届く", "seed": 1,
  "stages": {"plain": {"name": "平野の道", "like": "plain-road", "values": {"walk": "straight"}}},
  "cast": [{"id": "run", "name": "伝令", "person": {"seed": 5, "sex": 1, "age": 24, "costume": "ancient.soldier"}},
    {"id": "old", "name": "長老", "person": {"seed": 7, "sex": 1, "age": 62, "costume": "ancient.citizen"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "平野の道", "stage": "plain", "time": "day", "seen": "as-film", "begins": {"at": {"run": "road-start", "old": "road-middle-across"}, "faces": {"old": "run"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "run", "size": "whole", "from": "side"},
        {"id": "e2", "do": "walk", "who": "run", "to": "road-middle", "pace": "run"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "run", "size": "chest"},
        {"id": "e4", "do": "look", "who": "run", "at": "old"},
        {"id": "e5", "do": "look", "who": "old", "at": "run"},
        {"id": "e6", "do": "say", "who": "run", "text": "勝ちました。味方の勝ちです。"}] },
      { "id": "b3", "events": [{"id": "e7", "do": "shot", "on": "old", "size": "chest"},
        {"id": "e8", "do": "say", "who": "old", "text": "よく走ってくれた。"}] }] }] }
```

<!-- 確かめた版 1-74c2ea -->
