# 八人の名前と赤い印がある証言の紙

淡い色の紙八枚が、四枚ずつ二列に並ぶ。どれも波線の文と、手書きの欧文の姓と、赤い丸い印がある。
1677年にレーウェンフックの水を見た八人の証言が元で、文面は読めない作り物。並べた全体は横86 cm。

- 使える所: JSON の台本
- 別名: 八人の証言、証言書、署名、署名した文書、宣誓書、書類、文書、連名、目撃者、王立協会、レーウェンフック、testimony、sworn statements、documents
- 向く: 何人もが同じものを見たと書いてくれた、と紙を並べて示す場面。信じてもらうための証明として、上から八人の名前を見せる画
- 向かない: 一枚だけを大きく見せるなら `props/signedsheet`。手に取って渡す手紙は `props/letter`
- 置き方: `stages/room`（値 table は wood）の机の `table-middle`、人は `behind-table`。
- 撮り方: 人を狙う膝までの寄り（front）は顔が映り、名前は読めない。物を狙う胸までの寄り（高さ high）で八枚と名前が入る
- 注意: 物を狙う接写は、端の紙と名前が切れる
- 時間: 動かない。手に取ることもできない

レーウェンフックが八人の証言を示して話す台本。このまま動く。

```json
{ "format": 2, "title": "八人の証言", "seed": 1,
  "stages": {"study": {"name": "仕事部屋", "like": "room", "values": {"table": "wood"}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 44, "origin": {"white": 1}, "hair": {"kind": "bigCurls", "hat": "none"}, "wear": {"top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "shoulders": "none", "slung": "none"}}}],
  "props": [{"id": "eightletters", "name": "八人の証言", "prop": "eightletters"}],
  "scenes": [{ "id": "s1", "title": "八人の証言", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"antoni": "behind-table", "eightletters": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "antoni", "size": "knees", "from": "front"}, {"id": "e2", "do": "say", "who": "antoni", "text": "八人が、見たことを書いてくれました。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "eightletters", "height": "high", "size": "chest"}, {"id": "e4", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "antoni", "size": "knees", "from": "front"}, {"id": "e6", "do": "say", "who": "antoni", "text": "一枚ずつに、名前と赤い印があります。"}]}] }] }
```

- 紙を机ごと引いて見せる: 2拍目の `size` を `"knees"` にする（名前は小さくなる）

<!-- 確かめた版 4-6b3587 -->
