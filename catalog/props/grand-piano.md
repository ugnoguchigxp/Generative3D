# ふたの開いたグランドピアノと椅子

黒いグランドピアノ。ふたを支え棒で開き、鍵盤の手前に椅子を置いた形。

- 使える所: JSON の台本
- 別名: ピアノ、グランドピアノ、鍵盤楽器、楽器、grand piano、piano
- 向く: ふたを開いたグランドピアノと鍵盤をひと目で見る場面。
- 向かない: 鍵盤を弾く、ふたを開閉する、椅子に座る場面。
- 置き方: `stages/room`（机を無し、幅12・奥行き10・高さ4 m）の `floor-middle`。
- 近い物: 別に腰掛けを置くなら、人物が座れる `props/stool` を使う。

```json
{ "format": 2, "title": "ふたの開いたグランドピアノと椅子", "seed": 1,
  "stages": {"hall": {"name": "展示室", "like": "room", "values": {"table": "none", "wide": 12, "deep": 10, "high": 4}}},
  "cast": [],
  "props": [{"id": "it", "name": "ふたの開いたグランドピアノと椅子", "prop": "grand-piano", "values": {}}],
  "scenes": [{"id": "exhibit", "title": "展示", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at": {"it": "floor-middle"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole"},
      {"id": "e2", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 1-9a0a8b -->
