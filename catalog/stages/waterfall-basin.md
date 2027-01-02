# 山の沢に落ちる滝つぼと木の橋

高い岩壁と杉の森に囲まれた所に滝が白く落ち、滝つぼから沢が手前へ流れる。沢には手すりのある木の橋が架かり、両側の草地には赤茶の落ち葉が積もる。水と霧は動く。

- 使える所: JSON の台本
- 別名: 滝つぼ、山の滝、沢、渓流、滝のある谷、杉の山、秘境の水辺、板の橋、山道の橋、修行の滝、waterfall basin、mountain stream
- 向く: 旅人が山道で滝に出会い、橋のそばで話す場面。滝を背に二人が向き合う場面
- 向かない: 滝だけを実物大で見せる名所の画は `stages/waterfall`。滝の無い川で水に足を入れるなら `stages/river-bank`
- 置き方: 道は `fall-path`、その隣 `fall-path-beside`。奥の草地は `pool-shore`
- 人の後ろ: 二人を横から撮ると滝が後ろに入る。肩越しの寄りは、向きによって杉の森と沢になる
- 撮り方: `wide` は橋と滝の全体で人は小さい。話す場面は `on-the-fall-path` と胸までの寄り。`above` は橋と沢の配置
- 注意: `low-by-the-pool` と `close-to-the-pool` は膝の高さから草地と滝を見る寄り。大きな物を置く場面向き
- 近い物: 尾根の道を歩く場面は `stages/mountain-trail`

男が道で待ち、連れが草地から来て滝の前で話す台本。このまま動く。

```json
{ "format": 2, "title": "滝の前で", "seed": 1,
  "cast": [{"id": "kai", "name": "かい", "person": {"seed": 2, "sex": 1, "age": 30, "costume": "oldJapan.villager"}},
    {"id": "saki", "name": "さき", "person": {"seed": 1, "sex": 0, "age": 24, "costume": "oldJapan.villager"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "滝の前で", "stage": "waterfall-basin", "time": "day", "seen": "as-film",
    "begins": {"at": {"kai": "fall-path", "saki": "pool-shore"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "saki", "to": "fall-path-beside"}] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "shot": "on-the-fall-path"},
        {"id": "e4", "do": "look", "who": "kai", "at": "saki"},
        {"id": "e5", "do": "look", "who": "saki", "at": "kai"},
        {"id": "e6", "do": "say", "who": "kai", "text": "この沢の先が、滝だ。"}] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "on": "saki", "size": "chest"},
        {"id": "e8", "do": "say", "who": "saki", "text": "大きな音。水しぶきが、ここまで来る。"}] },
      { "id": "b4", "events": [
        {"id": "e9", "do": "shot", "on": "kai", "size": "chest"},
        {"id": "e10", "do": "say", "who": "kai", "text": "橋を渡って、もっと近くで見よう。"}] } ] }] }
```

<!-- 確かめた版 2-33a526 -->
