# 睡蓮の池（緑の反り橋と葦）

睡蓮の葉が浮く池を葦とがまの穂が囲み、奥のくびれに緑の反り橋が架かる。手前は砂の小道とベンチ、右に板の桟橋、左に手漕ぎ舟があり、まわりは明るい若葉の林。絵画の庭園を思わせる作り物。

- 使える所: JSON の台本
- 別名: 睡蓮、すいれん、蓮の池、モネの庭、印象派の風景、緑の太鼓橋、葦の池、水辺の庭園、公園の池、池のほとり、水草の沼、water lilies、Monet pond
- 向く: 親子がベンチに座って花を眺めながら話す場面
- 向かない: 橋の上に立つ場面（奥の橋には立ち位置が無い。橋の上で話すなら `stages/garden-pond`）
- 置き方: ベンチに座る人は `bench` に置いて座らせ、相手は `bank` から `bench-beside` へ
- 人の後ろ: ベンチの母を胸までの寄りで撮ると葦と林、小道の娘の寄りでは睡蓮の池と桟橋が入る
- 撮り方: `wide` で池と橋と二人の全身が入る
- 季節: ふつうは4月。値 `season` を `autumn` にすると、かえでが赤くなる。`winter` で葉が落ちる
- 近い物: 杉の森に囲まれ橋の無い池は `stages/forest-pond`

ベンチの母のところへ娘が来て、睡蓮の話をする台本。このまま動く。

```json
{ "format": 2, "title": "睡蓮の池のベンチ", "seed": 1,
  "cast": [
    {"id": "haha", "name": "母", "person": {"seed": 3, "sex": -1, "age": 55, "costume": "gaslight.lady"}},
    {"id": "musume", "name": "娘", "person": {"seed": 1, "sex": -1, "age": 24, "costume": "gaslight.maid"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "睡蓮の池のベンチ", "stage": "lily-pond", "time": "day", "seen": "as-film",
    "begins": {"at": {"haha": "bench", "musume": "bank"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "sit", "who": "haha", "on": "bench-seat", "already": true},
        {"id": "e2", "do": "shot", "shot": "wide"},
        {"id": "e3", "do": "walk", "who": "musume", "to": "bench-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "on": "haha", "size": "chest"},
        {"id": "e5", "do": "look", "who": "haha", "at": "musume"},
        {"id": "e6", "do": "say", "who": "haha", "text": "睡蓮が、今年も咲いたわ。"} ] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "on": "musume", "size": "chest"},
        {"id": "e8", "do": "look", "who": "musume", "at": "haha"},
        {"id": "e9", "do": "say", "who": "musume", "text": "きれいですね。"} ] } ] }] }
```

<!-- 確かめた版 2-247d25 -->
