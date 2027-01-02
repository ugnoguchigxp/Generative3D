# しずくの瓶（上の瓶から下の瓶へ水が一滴ずつ落ちる台）

茶色い木の台と柱に、口を下にした瓶が留めてあり、真下に口の細い瓶が立つ。開く合図のあと、しずくが一滴ずつ落ちる。高さは49 cmで、淡い色の簡素な絵柄。

- 使える所: JSON の台本
- 別名: しずく、水滴、滴る水、一滴ずつ、しずくの瓶、瓶と台、水が落ちる、滴下、落下の実験、ガリレオの船の実験、dripper、water drop、dripping bottle、drip
- 向く: 船の部屋で、しずくがどこへ落ちるかを見つめて考える場面。机の上で水が一滴ずつ落ちる画
- 向かない: 瓶を傾けて水を注ぐ場面（できるのは持つ、置く、しずくを落とすことだけ）
- 置き方: `stages/room`（`style` medieval、幅6、奥行き4.5、高さ2.3）の `table-middle`
- 撮り方: 接写で二つの瓶と落ちるしずくが大きく映るが、上の瓶の頭は切れる。膝までの寄りは全体が入るが小さい
- 時間: しずくは1.6秒ごとに落ち、87.6秒で最後の形になる
- 近い物: 池に落ちた一滴の油を見せるのは `props/oilpond`

しずくが落ちるのを、船の客が見つめる台本。

```json
{ "format": 2, "title": "しずくの瓶", "seed": 1,
  "stages": {"red-ship": {"name": "赤い敷物の船", "like": "room", "values": {"sun": "none", "style": "medieval", "lamp": "pierced", "wide": 6, "deep": 4.5, "high": 2.3, "ceiling": "flat", "windows": 1, "windowWide": 0.8, "windowHigh": 0.6, "windowLow": 1.1, "wallStuff": "timber-wall", "floorStuff": "dark-floor", "ceilingStuff": "cedar-ceiling", "trimStuff": "walnut", "doorStuff": "walnut", "lamps": 1}}},
  "cast": [{"id": "friend", "name": "船の客", "person": {"seed": 1742, "sex": 1, "age": 41, "costume": "medieval.townsfolk", "blend": "southEuropean"}}],
  "props": [{"id": "dripper", "name": "しずくの瓶", "prop": "dripper"}],
  "scenes": [{ "id": "s1", "title": "しずくの瓶", "stage": "red-ship", "time": "day", "seen": "as-film",
    "begins": {"at": {"friend": "by-the-window", "dripper": "table-middle"}, "faces": {"friend": "dripper"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "dripper", "size": "close"}, {"id": "e2", "do": "comeOpen", "what": "dripper"}, {"id": "e3", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "on": "friend", "size": "chest"}, {"id": "e5", "do": "look", "who": "friend", "at": "dripper"}, {"id": "e6", "do": "say", "who": "friend", "text": "水が、一滴、また一滴。"}]},
      {"id": "b3", "events": [{"id": "e7", "do": "shot", "on": "dripper", "size": "close"}, {"id": "e8", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-271195 -->
