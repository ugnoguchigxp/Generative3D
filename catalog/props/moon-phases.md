# 新月から満月、次の新月までの月相を並べた板

暗い板に、月の見え方を8つ並べる。北半球で見える向きで、左から新月、満ちる月、満月、欠ける月の順に読む。

- 使える所: JSON の台本
- 別名: 月の満ち欠け、月相、新月、上弦の月、満月、下弦の月、三日月、lunar phases、moon phases
- 向く: 月の明るい部分がどう変わるかを、8つの絵で順に見る場面。
- 向かない: 月食の場面には `props/mooneclipse`。
- 置き方: `stages/room`（机を無し、幅12・奥行き10・高さ4 m）の `floor-middle`。
- 近い物: `props/moonrow` は地球と月の距離を扱う。

```json
{ "format": 2, "title": "新月から満月、次の新月までの月相を並べた板", "seed": 1,
  "stages": {"hall": {"name": "展示室", "like": "room", "values": {"table": "none", "wide": 12, "deep": 10, "high": 4}}},
  "cast": [],
  "props": [{"id": "it", "name": "新月から満月、次の新月までの月相を並べた板", "prop": "moon-phases", "values": {}}],
  "scenes": [{"id": "exhibit", "title": "展示", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at": {"it": "floor-middle"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole"},
      {"id": "e2", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 1-7f3365 -->
