# 電車・新幹線・蒸気機関車（SL）などを選べる鉄道車両の模型

実車の10分の1の模型を1両置く。値 `kind` で6種から選び、初めは地下鉄。窓と扉、台車が見える。蒸気機関車だけは後ろに炭水車が付く。

- 使える所: JSON の台本
- 別名: 電車、汽車、列車、鉄道、鉄道車両、車両、鉄道模型、乗り物、地下鉄、在来線、通勤電車、新幹線、TGV、機関車、蒸気機関車、SL、路面電車、市電、train、railway
- 向く: 車両一両の側面と窓の並びを見る場面。
- 向かない: 車両が走る場面。丸い線路を走る鉄道模型の展示なら `props/fantrain`。
- 置き方: `stages/room`（机を無し、幅12・奥行き10・高さ4 m）の `floor-middle`。
- 近い物: `stages/station-platform` は駅のホームを見せる舞台。

| `kind` | 車両 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `metro`（初め） | 地下鉄 | 電車、メトロ、地下鉄車両、subway、metro | 銀色の車体に青い扉が片側3枚。屋根にパンタグラフ |
| `zairai` | 在来線の通勤電車 | 電車、在来線、普通電車、通勤電車、E231系、commuter train | 銀色の車体に黄緑の扉が片側4枚。屋根にパンタグラフ |
| `shinkansen` | 新幹線 | 新幹線電車、高速列車、高速鉄道、E5系、bullet train | 先頭車。長くとがった鼻、白い車体に赤い帯 |
| `tgv` | TGV | 高速列車、高速鉄道、フランスの新幹線、テージェーヴェー、high-speed train | 先頭車。新幹線より短い鼻、銀色の車体に青い扉 |
| `steam` | 蒸気機関車 | 汽車、機関車、SL、C62、steam locomotive | 黒いボイラーと煙突、大きな動輪、運転室。後ろに炭水車 |
| `tram` | 路面電車 | 市電、ちんちん電車、トラム、streetcar、tram | 赤い腰板にクリーム色の窓枠、黒い二重屋根。小さい木造車 |

```json
{ "format": 2, "title": "鉄道車両の模型", "seed": 1,
  "stages": {"hall": {"name": "展示室", "like": "room", "values": {"table": "none", "wide": 12, "deep": 10, "high": 4}}},
  "cast": [],
  "props": [{"id": "it", "name": "鉄道車両の模型", "prop": "train-model", "values": {}}],
  "scenes": [{"id": "exhibit", "title": "展示", "stage": "hall", "time": "day", "seen": "as-film", "begins": {"at": {"it": "floor-middle"}}, "beats": [
    { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "it", "size": "whole"},
      {"id": "e2", "do": "wait", "long": "long"}] } ] }] }
```

<!-- 確かめた版 1-c69237 -->
