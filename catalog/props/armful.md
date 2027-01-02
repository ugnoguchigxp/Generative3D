# 両手で持つ物（小包・ボール・絵本・お盆・バケツ・洗濯かごなど）

両手で体の前に持って運ぶ、いまの暮らしの品を一つ。値 `kind` で選び、初めは紙テープで閉じた段ボールの小包。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 荷物、小包、段ボール箱、宅配便、ボール、ビーチボール、絵本、タブレット、お盆、盆、トレー、バケツ、洗濯かご、クッション、通園かばん、幼稚園かばん、parcel、ball、picture book、tablet、tray、bucket、cushion
- 向く: 配達の人が小包を渡し、受け取った人が机に置く場面
- 向かない: 開ける、中に入れる、読む、画面を使う、ボールを投げる場面。運ぶ、渡す、置くだけ
- 向かない: ふたを開ける箱は `props/chest`、中身の入ったかごは `props/basket`、洗う布は `props/laundry`
- 置き方: `stages/room` で渡す人は `behind-table`、受ける人は `behind-table-beside`、置く所は `table-middle`
- 撮り方: 持つ、渡すは膝上の寄り。置いた後は物を高く（`high`）接写する
- 注意: 絵本とタブレットは水平に持つので、手の中では板の厚みが主に見える。表は置いてから上から撮る
- 近い物: 大きさや材料を選ぶ荷箱は `props/crate`、水を張って洗う桶は `props/tub`

| `kind` | 姿 |
| --- | --- |
| `parcel`（初め） | 小包。紙テープで閉じた段ボール箱 |
| `ball` | ボール。赤と生成りの縞 |
| `picture-book` | 絵本。閉じた青い表紙に黄色の丸と緑の葉 |
| `tablet` | タブレット。黒い画面の薄い板 |
| `tray` | お盆（トレー）。持ち手の穴がある空の木の盆 |
| `bucket` | バケツ。灰緑色で、針金の持ち手に木の握り。空 |
| `laundry-basket` | 洗濯かご。白いすき間のある大きなかご。空 |
| `cushion` | クッション。青い四角形で幅約45 cm |
| `school-bag` | 通園かばん（幼稚園かばん）。黄色で水色のひも |

小包を渡し、受け取った人が机に置く台本。このまま動く。

```json
{ "format": 2, "title": "小包を渡す", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room"}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 35, "costume": "today.everyday"}}],
  "props": [{"id": "box", "name": "小包", "prop": "armful"}],
  "scenes": [{ "id": "s1", "title": "小包を渡す", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "behind-table", "ben": "behind-table-beside", "box": "ann"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e2", "do": "say", "who": "ann", "text": "お届け物です。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e4", "do": "give", "who": "ann", "what": "box", "to": "ben"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ben", "size": "knees"}, {"id": "e6", "do": "putDown", "who": "ben", "what": "box", "at": "table-middle"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "box", "size": "close", "height": "high"}, {"id": "e8", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-379897 -->
