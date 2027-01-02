# ホームに着いて引き戸を開ける通勤電車

銀灰色の車体と緑がかった帯がある一両。引き戸が開くと車内の座席が見える。

- 使える所: JSON の台本
- 別名: 通勤電車、電車、列車、在来線、鉄道、プラットホーム、乗降口、停車、発車、引き戸、commuter train、sliding doors
- 向く: ホーム側から通勤電車の到着と扉の開閉を見る場面。
- 向かない: 人物を車内や座席に置く芝居。鉄道模型なら `props/train-model`。
- 置き方: `stages/station-platform` の`rail-car`。

| 値 | 選び方 |
| --- | --- |
| motion | 到着して開く `arrive`、閉じて発車 `depart`、開いた静止車 `open`、閉じた静止車 `closed` |

```json
{
  "format": 2,
  "title": "ホームに着いて引き戸を開ける通勤電車",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"ホームに着いて引き戸を開ける通勤電車","prop":"commuter-train","values":{}}],
  "scenes": [{"id": "one", "title": "ホームに着いて引き戸を開ける通勤電車", "stage": "station-platform", "time": "day", "seen": "as-film", "begins": {"at":{"it":"rail-car"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","shot":"from-platform"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-9f9919 -->
