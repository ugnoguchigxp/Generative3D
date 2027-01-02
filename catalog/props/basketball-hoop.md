# 屋外のバスケットゴール

支柱に白い板、赤茶のリングと吊り網が付く。リングは地上3.05 m。

- 使える所: JSON の台本
- 別名: バスケットゴール、バスケットボール、バスケ、ゴールリング、バックボード、吊り網、シュート、屋外ゴール、basketball hoop、backboard
- 向く: コートのゴールを見上げる場面。
- 向かない: ボールが当たったときにリングや網が動く場面。
- 置き方: `stages/stone-square` の`square`。
- 近い物: `props/soccer-goal` は地面まで開いた幅の広いゴール。

```json
{
  "format": 2,
  "title": "屋外のバスケットゴール",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"屋外のバスケットゴール","prop":"basketball-hoop","values":{}}],
  "scenes": [{"id": "one", "title": "屋外のバスケットゴール", "stage": "stone-square", "time": "day", "seen": "as-film", "begins": {"at":{"it":"square"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"whole"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-9b2ca1 -->
