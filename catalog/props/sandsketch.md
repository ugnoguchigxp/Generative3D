# 砂に描いたモーターの図（地面の絵）

平たい丸い砂の上に、二重の丸と四方のぎざぎざのコイル、回る向きの矢印が茶色の線で描いてある。差し渡し約1.5 mで、厚みはほとんど無い。テスラが1882年にブダペストの公園で杖で描いた話で使う作り物。

- 使える所: JSON の台本
- 別名: 砂の図、地面の図、砂に描いた絵、土に描いた図、地面の落書き、棒で描いた図、モーターの下書き、思いつきの図、ひらめき、公園の砂、sand drawing、ground sketch、diagram in the sand
- 向く: 公園で思いついた仕組みを地面に描いて、友人に見せる場面
- 向かない: 線が少しずつ描かれていく場面（初めから描き上がっている）
- 置き方: `stages/city-park` の `on-the-path-beside` に置き、人は `on-the-path`
- 撮り方: 物を狙った高い全身の寄りか接写で線が読める。人の目の高さの引きでは薄くつぶれる
- 近い物: 板に清書して画架に立てた同じ図は `props/motorsketch`

夕方の公園で、地面の図を友人に見せる台本。このまま動く。

```json
{ "format": 2, "title": "砂の上のモーター", "seed": 1,
  "stages": {"park": {"name": "公園", "like": "city-park", "values": {"lamp": "gas", "trees": "corners", "sunset": "ahead", "beyond": "fields"}}},
  "cast": [{"id": "tesla", "name": "テスラ", "person": {"seed": 7080, "sex": 1, "age": 31, "costume": "gaslight.inventor"}}, {"id": "friend", "name": "友人", "person": {"seed": 7081, "sex": 1, "age": 27, "costume": "gaslight.gentleman"}}],
  "props": [{"id": "sand", "name": "砂の図", "prop": "sandsketch"}],
  "scenes": [{"id": "s1", "title": "公園", "stage": "park", "time": "evening", "begins": {"at": {"friend": "on-the-path", "tesla": "on-the-path-beside", "sand": "on-the-path-beside"}, "faces": {"friend": "sand", "tesla": "sand"}}, "seen": "as-film",
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "sand", "size": "whole", "height": "high"}, {"id": "e2", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "tesla", "how": "over-shoulder", "with": "friend"}, {"id": "e4", "do": "look", "who": "tesla", "at": "friend"}, {"id": "e5", "do": "say", "who": "tesla", "text": "見てくれ。ここに、ぼくのモーターがある。"}] }] }] }
```

<!-- 確かめた版 2-ddd0f8 -->
