# ネット付きのサッカーゴール

白い横木と柱、斜め後ろへ張った網がある。幅は7.32 m。

- 使える所: JSON の台本
- 別名: サッカーゴール、サッカー、フットボール、ゴール枠、ゴールポスト、ゴールネット、競技場、soccer goal、football goal、goal net
- 向く: 屋外でゴールの正面と奥行きを見せる場面。
- 向かない: ボールが当たって網がたわむ動き。
- 置き方: `stages/stone-square` の`square`。
- 近い物: `props/basketball-hoop` は高いリングと板で受ける別競技のゴール。

```json
{
  "format": 2,
  "title": "ネット付きのサッカーゴール",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"ネット付きのサッカーゴール","prop":"soccer-goal","values":{}}],
  "scenes": [{"id": "one", "title": "ネット付きのサッカーゴール", "stage": "stone-square", "time": "day", "seen": "as-film", "begins": {"at":{"it":"square"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"far"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-149955 -->
