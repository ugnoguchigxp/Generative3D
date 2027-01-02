# 革の手さげかばん（書類かばん、ふたと二本のベルト）

茶色い革の平たいかばん。上からかぶさるふたに二本のベルトが掛かり、上に持ち手が一つ付く。
幅40 cmで、人は下げた腕の先に提げる。簡素な絵柄。

- 使える所: JSON の台本
- 別名: ブリーフケース、書類かばん、書類鞄、通勤かばん、革かばん、革鞄、ビジネスバッグ、学者のかばん、先生のかばん、briefcase、satchel、leather bag、attache case
- 向く: 勤め人や学者の忘れた書類かばんを、人が届けて手わたす場面
- 向かない: ふたを開けて書類を出す場面（開かない。開く箱は `props/chest`）
- 置き方: 人に持たせるか、床に立てて置く。事務所なら `stages/room` の `style` を `office` にする
- 値: `stuff` は革の色と質（`brown-leather`・`tan`・`suede`）。`wide`（0.28〜0.5）・`body`（0.2〜0.36）・`deep`（0.05〜0.18）
- 撮り方: 全身の寄りなら、下げたかばんが下まで入る。ひざから上の寄りは下が切れる
- 近い物: 持ち手の付いた今の手提げは `props/handbag`、車輪の付いた旅行かばんは `props/suitcase`

事務所で、忘れたかばんを届けて手わたす台本。このまま動く。

```json
{ "format": 2, "title": "忘れたかばん", "seed": 1,
  "stages": {"office": {"name": "事務所", "like": "room", "values": {"style": "office", "table": "none"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}, {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 40, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "bag", "name": "書類かばん", "prop": "briefcase"}],
  "scenes": [{ "id": "s1", "title": "忘れたかばん", "stage": "office", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "floor-middle", "ben": "floor-middle-beside", "bag": "ann"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e2", "do": "say", "who": "ann", "text": "これ、お忘れですよ。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "with": "ben", "size": "whole"}, {"id": "e4", "do": "give", "who": "ann", "what": "bag", "to": "ben"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ben", "size": "whole"}, {"id": "e6", "do": "look", "who": "ben", "at": "ann"}, {"id": "e7", "do": "say", "who": "ben", "text": "助かりました。"}] }] }] }
```

<!-- 確かめた版 1-a53233 -->
