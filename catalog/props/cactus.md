# 柱サボテン（砂漠に立つ、腕のある大きなサボテン）

緑の太い一本の柱から、二本の腕が横へ出て上へ曲がる。先は丸く、とげやひだは無い。
高さ2.4 mの、アメリカ西部の砂漠の形。なめらかな簡素な絵柄。

- 使える所: JSON の台本
- 別名: サボテン、仙人掌、弁慶柱、ベンケイチュウ、サワロ、柱サボテン、多肉植物、砂漠の植物、荒野の植物、cactus、saguaro、desert plant
- 向く: 砂漠の道ばたに立つ大きなサボテンを、旅人が眺める画
- 向かない: 鉢に植えた小さな植物は `props/furnishing` の鉢植え
- 置き方: `stages/sand-road` の `off-the-road` に置き、人は `road-middle` からサボテンを向く
- 値: `high`（1〜4 m）、`arms`（腕の数、0〜5）、`thick`（高さに対する太さ、0.06〜0.16）
- 撮り方: 全身の寄りや引きで根元から先まで入る。胸までの寄りは上下が切れる。見る向きで腕が幹に重なる

砂の道で、人がサボテンを眺める台本。このまま動く。

```json
{ "format": 2, "title": "砂の道のサボテン", "seed": 1,
  "stages": {"sand": {"name": "砂の道", "like": "sand-road", "values": {"walk": "straight"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "cactus", "name": "サボテン", "prop": "cactus"}],
  "scenes": [{ "id": "s1", "title": "砂の道のサボテン", "stage": "sand", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "road-middle", "cactus": "off-the-road"}, "faces": {"ann": "cactus"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "cactus", "size": "whole", "with": "ann"}, {"id": "e2", "do": "say", "who": "ann", "text": "大きなサボテンだ。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "cactus", "size": "far"}, {"id": "e4", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-0e357a -->
