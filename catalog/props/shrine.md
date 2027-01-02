# 神社の鳥居と拝殿の正面

朱色の鳥居と、暗い屋根・木の格子・踏み段がある拝殿の二種類。

- 使える所: JSON の台本
- 別名: 神社、鳥居、拝殿、社殿、神社の門、朱塗り、参拝、境内、torii、Shinto shrine、worship hall
- 向く: 境内で鳥居の向こうに人が立つ場面。
- 向かない: 拝殿の内部や仏教寺院の場面。寺の外廊下には `stages/temple-veranda`。
- 置き方: `stages/stone-square` の`square`。

| 値 | 選び方 |
| --- | --- |
| kind | 鳥居 `torii`、拝殿の外観 `hall` |

```json
{
  "format": 2,
  "title": "神社の鳥居と拝殿の正面",
  "seed": 1,
  "cast": [],
  "props": [{"id":"it","name":"神社の鳥居と拝殿の正面","prop":"shrine","values":{}}],
  "scenes": [{"id": "one", "title": "神社の鳥居と拝殿の正面", "stage": "stone-square", "time": "day", "seen": "as-film", "begins": {"at":{"it":"square"}}, "beats": [
    {"id":"show","events":[{"id":"e1","do":"shot","on":"it","size":"whole"},{"id":"e2","do":"wait","long":"long"}]}
  ]}]
}
```

<!-- 確かめた版 1-71e83a -->
