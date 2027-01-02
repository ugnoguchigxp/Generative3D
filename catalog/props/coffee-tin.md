# ふたの閉じたコーヒーの缶（粉の缶を手に持って運ぶ）

濃い紺の円筒の缶に、灰色のふたが閉じている。高さ約14 cm、直径約10 cm。文字や絵は無い。片手で持てる。

- 使える所: JSON の台本
- 別名: コーヒー缶、缶、かん、コーヒー、珈琲、コーヒーの粉、保存缶、茶筒、台所、喫茶店、食料品店、coffee、tin、can
- 向く: 台所で、人が缶を持って食卓へ歩き、「買ってきた」と話して置く場面
- 向かない: ふたを開けて粉をすくう場面（開かない）
- 置き方: `stages/kitchen` で、人は `cooker` から `dining` へ歩き、缶は `table-middle` に置く
- 撮り方: 話す人はひざまでの寄りにすると、顔と缶が入る。胸までの寄りでは、缶が字幕の裏になる
- 撮り方: 置いた缶は、缶を狙う接写で大きく映る
- 近い物: 入っているコーヒーを飲むカップは `props/mug`

人が缶を食卓へ運んで置く台本。このまま動く。

```json
{ "format": 2, "title": "缶を運ぶ", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "tin", "name": "コーヒーの缶", "prop": "coffee-tin"}],
  "scenes": [{ "id": "s1", "title": "缶を運ぶ", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "cooker", "tin": "ann"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "whole"}, {"id": "e2", "do": "walk", "who": "ann", "to": "dining"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e4", "do": "say", "who": "ann", "text": "新しいコーヒーを、買ってきたよ。"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "whole", "with": "tin"}, {"id": "e6", "do": "putDown", "who": "ann", "what": "tin", "at": "table-middle"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "tin", "size": "close"}, {"id": "e8", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-5d3eb9 -->
