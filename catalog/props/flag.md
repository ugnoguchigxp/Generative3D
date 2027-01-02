# 手に持つ小旗（台の付いた案内や目印の旗）

丸い台から細い竿が立ち、波打つ赤い四角の布が張る小さな旗。初めの高さは50 cm。
片手で竿を立てて胸の前に持ち、足の台もいっしょに付いてくる。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 旗、小旗、はた、手旗、フラッグ、目印の旗、案内の旗、ガイドの旗、三角旗、ペナント、陣地の印、到達点、flag、pennant、marker flag
- 向く: 案内する人が旗を持って歩き、着いた所に置いて集合の目印にする場面
- 向かない: 帆柱や屋根に掲げる大きな旗（高さは0.9 mまで）、国の旗や文字の入った旗（模様は無い）
- 置き方: 人に持たせるか、床に置く。置くと台で立つ。広場なら `stages/stone-square`
- 値: `like` を `pennant` にすると三角旗、`waves` を0にすると平らな布。`high` は高さ（0.2〜0.9 m）。`stuff` は布の色
- 撮り方: 持つ人はひざから上の寄りで旗が全部入る。向きによって布が細い帯に見えたり、あごや胸に重なったりする
- 撮り方: 置いた旗は小さい。全身の寄りを旗に向けると台から布まで入るが、そばの人の頭は画面から切れる
- 注意: `high` が0.9の三角旗は、正面から撮ると布が顔の前に来る
- 近い物: 旗の立つ三つの島へ鳥が渡る模型は `props/islandbirds`

旗を持った人が歩き、置いて集合の目印にする台本。このまま動く。

```json
{ "format": 2, "title": "旗を持って案内する", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "flag", "name": "案内の旗", "prop": "flag"}],
  "scenes": [{ "id": "s1", "title": "旗を持って案内する", "stage": "stone-square", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "square", "flag": "ann"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e2", "do": "say", "who": "ann", "text": "こちらです。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "how": "follow"}, {"id": "e4", "do": "walk", "who": "ann", "to": "meeting"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "whole"}, {"id": "e6", "do": "putDown", "who": "ann", "what": "flag"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "flag", "size": "whole"}, {"id": "e8", "do": "say", "who": "ann", "text": "集合は、この旗の所です。"}] }] }] }
```

<!-- 確かめた版 1-4b546c -->
