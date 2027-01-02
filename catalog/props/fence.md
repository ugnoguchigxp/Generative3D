# 柵の一区画（木の横木・板柵・鉄柵・石の欄干）

左端の角柱から、2本の木の横木が右へ伸びる柵の一区画。長さ2 m、高さ90 cm。右端に柱は無い。
値で、縦板の板柵、黒い鉄の縦棒の柵、石の欄干になる。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 柵、さく、垣根、囲い、木柵、板塀、板柵、鉄柵、鉄格子の柵、欄干、手すり、牧場の柵、庭の囲い、fence、railing、balustrade、paddock
- 向く: 牧場や庭の境の柵を一区画置き、そばの人と見せる画
- 向かない: 長い囲いを見せる場面は `stages/farmland` か `stages/bamboo-path`。開け閉めする門
- 置き方: `stages/plain-road` の `off-the-road` に置き、人は `off-the-road-beside`。長い面が見る側を向く
- 値: `wide` は長さ（1〜3 m）、`high` は高さ（0.45〜1.5 m）
- 撮り方: ひざから上の寄りを柵に向けると面が大きく映り、そばの人の頭は切れる。人は全身の寄りで撮る

| 値 `kind` | 姿 |
| --- | --- |
| `rails`（初め） | 柱と横木2本の木の柵 |
| `laths` | 細い縦板がすき間を空けて並ぶ板柵 |
| `iron` | 黒い細い縦棒の鉄柵 |
| `stone` | 壺形の柱が並ぶ灰色の石の欄干 |

道ばたの柵のそばで、人が話す台本。このまま動く。

```json
{ "format": 2, "title": "道ばたの柵", "seed": 1,
  "stages": {"plain": {"name": "平野の道", "like": "plain-road", "values": {"walk": "straight"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "fence", "name": "柵", "prop": "fence"}],
  "scenes": [{ "id": "s1", "title": "道ばたの柵", "stage": "plain", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "off-the-road-beside", "fence": "off-the-road"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "fence", "size": "whole", "with": "ann"}, {"id": "e2", "do": "say", "who": "ann", "text": "ここから先は牧場です。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "fence", "size": "far"}, {"id": "e4", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-0b3cd0 -->
