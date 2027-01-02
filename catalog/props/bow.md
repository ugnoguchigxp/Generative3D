# 弓と矢（弦を張って射る、まっすぐな弓と反り返った弓）

人の背丈より少し短い木の弓で、まん中の握りを片手で持つ。弦を張った弓はゆるく弓なりに曲がり、弦を外すと、まっすぐな棒か、両端が逆に反った波の形に戻る。矢は射るときだけ現れる。時代や国を決める飾りの無い、簡素な絵柄。

- 使える所: JSON の台本
- 別名: 弓、弓矢、矢、アーチェリー、反曲弓、武器、英雄の弓、弓術の弓、射手の道具、bow、bow and arrow、archery
- 向く: 弓の名手が弦を張り、一本の矢を放つ場面（オデュッセウスの帰還など）。弦の外れた弓を曲げようとして、力んでも張れない腕比べ
- 向かない: 身の丈を超える和弓や弓道（長さは1.5 m まで）。座ったまま射る場面。矢が的や人に当たる画。人形が的に当てる見せ物は `props/bowdoll`
- 置き方: 床に置き、射る人と同じ立ち位置にすると拾える。弦を外して始めることもできる。射るのは弦を張った弓だけで、立った人が、もう片方の手を空けて射る
- 向き: 拾った人が射ると矢は本人の右（画面の左）へ、手渡された人が射ると本人の左、渡した人のいる側へ飛ぶ。射る前に、その側から人をどかす
- 撮り方: 弦を張る所は全身で撮る。射る所は、全身の寄りだと弓の上の端が切れるので、もっと引く。`stages/stone-square` なら見る場所 `medium`

| 値 `like` | 姿 |
| --- | --- |
| `plain`（初めの値） | ひと続きのゆるい弧 |
| `recurved` | 両端が外へ反り返る |

値 `long` は弓の長さ（0.9〜1.5 m）、`wood` は木の色。

人が弦の外れた弓を拾い、弦を張って射る台本。このまま動く。

```json
{ "format": 2, "title": "弓を射る", "seed": 1,
  "cast": [{ "id": "ken", "name": "ケン", "person": { "seed": 2, "sex": 1, "age": 30 } }],
  "props": [{ "id": "yumi", "name": "弓", "prop": "bow" }],
  "scenes": [{ "id": "s1", "title": "広場", "stage": "stone-square", "time": "day", "seen": "as-film",
    "begins": { "at": { "ken": "square", "yumi": "square" }, "are": { "yumi": "unstrung" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "ken", "with": "yumi", "size": "whole", "from": "front", "height": "above" }, { "id": "e2", "do": "pickUp", "who": "ken", "what": "yumi" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "ken", "size": "whole" }, { "id": "e4", "do": "use", "who": "ken", "what": "yumi", "how": "string" }] },
      { "id": "b3", "events": [{ "id": "e5", "do": "shot", "shot": "medium" }, { "id": "e6", "do": "use", "who": "ken", "what": "yumi", "how": "shoot" }] }] }] }
```

- 力んで張れない: `e4` の `how` を `bend` にし、`b3` を消す（弓は外れたまま）
- 反り返った弓にする: `yumi` に `"values": { "like": "recurved" }` を足す

<!-- 確かめた版 1-ca3d76 -->
