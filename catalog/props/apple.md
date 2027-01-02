# 赤いりんごと黄金のリンゴ（手に持って、ひと口ずつかじる果物）

初めは短い軸の付いた、濃い赤の丸いりんご。直径約8 cmで、片手に収まる。かじると欠けて、白っぽい中身が出る。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: りんご、リンゴ、林檎、赤い実、果物、くだもの、おやつ、食べ物、台所、果樹園、八百屋、apple、fruit、北欧神話の神具、イズンの黄金のリンゴ、黄金のリンゴ、黄金の林檎、金の林檎、イズンのリンゴ、若返りの実、golden apple
- 向く: 台所でりんごを食べる場面、小箱から黄金のリンゴを取り出してかじる場面
- 向く: 広場の石畳に置いたりんごを、人がかがんで拾い、かじる場面
- 向かない: かごに盛った果物を一つずつ取り出す場面（`props/basket` の中身は取り出せない）
- 置き方: イズンが使う小箱は `props/chest` で、リンゴの置き場に箱の名前を書く
- 置き方: `stages/kitchen` で人は `dining`。初めから人に持たせ、置くときは `table-middle`
- 撮り方: 胸までの寄りを人に向けると、食べる口元と欠けた跡が入る。置いたりんごは、りんごを狙う接写で大きく映る
- 注意: 台所の `dining` で、ひざまでの寄りにすると、下げた手の指がりんごのほとんどを隠すことがある
- 色: `skin` は通常の赤が `natural`、黄金のリンゴが `gold`。軸とかじった面の色はどちらも同じ
- 近い物: 両腕で抱える大きな実は `props/giant-peach`

人がりんごをかじり、食卓に置く台本。このまま動く。

```json
{ "format": 2, "title": "りんごをかじる", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "apple", "name": "りんご", "prop": "apple"}],
  "scenes": [{ "id": "s1", "title": "りんごをかじる", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "dining", "apple": "ann"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e2", "do": "use", "who": "ann", "what": "apple", "how": "eat"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e4", "do": "use", "who": "ann", "what": "apple", "how": "eat"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e6", "do": "say", "who": "ann", "text": "甘いりんご。"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ann", "size": "whole", "with": "apple"}, {"id": "e8", "do": "putDown", "who": "ann", "what": "apple", "at": "table-middle"}] },
      { "id": "b5", "events": [{"id": "e9", "do": "shot", "on": "apple", "size": "close"}, {"id": "e10", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-71be82 -->
