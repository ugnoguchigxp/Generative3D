# 警報機付きの踏切の遮断機

黄と黒の縞の腕、上部の交差標識と二つの赤い灯がある。下ろした状態では灯が交互に点く。

- 使える所: JSON の台本
- 別名: 踏切、遮断機、踏切警報機、遮断棒、踏切標識、警報灯、遮断桿、鉄道踏切、level crossing、crossing gate
- 向く: 列車の手前で踏切の棒が降りる場面。
- 向かない: 線路と交差する道路の地形をこの物だけで作る用途。
- 置き方: `stages/stone-square` の`square`。
- 近い物: `props/traffic-signal` は道路の通行を知らせる横型の灯器。

| 値 | 選び方 |
| --- | --- |
| motion | 上げたまま `up`、下げたまま `down`、最初の数秒で下げる `lower` |

```json
{
  "format": 2,
  "title": "警報機付きの踏切の遮断機",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"警報機付きの踏切の遮断機","prop":"railway-barrier","values":{"motion":"lower"}}],
  "scenes": [{"id": "one", "title": "警報機付きの踏切の遮断機", "stage": "stone-square", "time": "day", "seen": "as-film", "begins": {"at":{"it":"square"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"whole"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-585113 -->
