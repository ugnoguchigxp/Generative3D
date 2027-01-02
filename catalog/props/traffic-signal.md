# 横型三灯の道路用信号機

灰色の支柱に横長の灯器が付き、丸い灯火が三つ並ぶ。指定した色の一灯が明るい。

- 使える所: JSON の台本
- 別名: 信号機、交通信号、車両用信号、赤信号、青信号、黄信号、三灯式、道路信号、交差点、traffic light、traffic signal
- 向く: 交差点の一灯を見せる場面。
- 向かない: 同じ場面で色が自動で切り替わる場面。
- 置き方: `stages/stone-square` の`square`。
- 近い物: `props/crosswalk` は横断する場所を示す路面の白線。

| 値 | 選び方 |
| --- | --- |
| phase | 赤 `red`、黄 `amber`、青緑 `green` |

```json
{
  "format": 2,
  "title": "横型三灯の道路用信号機",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"横型三灯の道路用信号機","prop":"traffic-signal","values":{}}],
  "scenes": [{"id": "one", "title": "横型三灯の道路用信号機", "stage": "stone-square", "time": "day", "seen": "as-film", "begins": {"at":{"it":"square"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"whole"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-47be8b -->
