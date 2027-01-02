# 落ちたロケットの残骸（焼けたエンジンと裂けた外板）

銅色の管が付いた灰青のエンジンが横倒しになり、裂けた白と灰色の板と輪の半分が散らばる。幅5.5 mで、高さは大人の腰ほど。平らな陰影の簡素な絵柄で、2006年の小型ロケットの失敗の話で使う作り物。

- 使える所: JSON の台本
- 別名: ロケットの残骸、残骸、がれき、墜落した機体、落ちたロケット、壊れたロケット、ロケットの破片、部品の散らばり、打ち上げ失敗、墜落現場、墜落事故、かけら、crash、wreck、debris、rocket wreckage
- 向く: 打ち上げに失敗した後、浜に散らばる残骸を仲間が見つめる場面
- 向かない: 人が破片を拾う、運ぶ場面（持てない）
- 置き方: 屋外の `back` に置く。砂浜にするなら `stages/seaside-town` の町を無し（`town` を none）にする
- 撮り方: 物を狙った膝までの低い寄りでエンジンと板が大きく映る。接写は板の一部だけになる
- 近い物: 形を保ったまま分解して並べた機体は `props/rocketapart`

浜に立つ人が残骸を見て話す台本。このまま動く。

```json
{ "format": 2, "title": "落ちたロケット", "seed": 1,
  "stages": {"island": {"name": "南の島", "like": "seaside-town", "values": {"town": "none", "floor": "sand", "border": "none", "trees": "none", "lamps": "none", "benches": 0, "planters": 0, "bins": 0, "bollards": 0, "tables": 0, "puddles": 0, "snow": 0, "beyond": "sea"}}},
  "cast": [{"id": "ken", "name": "ケン", "person": {"seed": 5014, "sex": 1, "age": 34, "wear": {"top": "tee", "over": "none", "bottom": "chinos", "shoes": "sneakers"}}}],
  "props": [{"id": "wreck", "name": "残骸", "prop": "wreck"}],
  "scenes": [{"id": "s1", "title": "浜", "stage": "island", "time": "day", "begins": {"at": {"wreck": "back", "ken": "left"}, "faces": {"ken": "wreck"}}, "seen": "as-film",
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "wreck", "size": "knees", "height": "low"}, {"id": "e2", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ken", "size": "chest"}, {"id": "e4", "do": "look", "who": "ken", "at": "wreck"}, {"id": "e5", "do": "say", "who": "ken", "text": "焼けたエンジンに、裂けた白い板だ。"}] }] }] }
```

<!-- 確かめた版 2-65841b -->
