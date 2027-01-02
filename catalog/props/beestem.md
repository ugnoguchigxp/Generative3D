# 花にとまるミツバチ（一本の花と大きめのハチ）

丸い三つ葉の付いた一本の茎に、桃色の小さな花が丸く集まるクローバーが咲き、黄と黒の縞のハチが一匹とまる。
高さ27 cmで、実物より大きく作った簡素な絵柄。ダニを馬の大きさとすると生き物はハチほど、という比べ話のための物。

- 使える所: JSON の台本
- 別名: ミツバチ、蜜蜂、ハチ、蜂、昆虫、花、クローバー、野の花、受粉、蜜を吸う、大きさのたとえ、大きさ比べ、花畑、bee、honeybee、flower、clover
- 向く: 大きさのたとえにハチを示して話す場面。野原や庭、牧場の花にミツバチが来ている所を寄って見せる画
- 向かない: ハチが花から花へ飛び移る場面。番号の付いた大きなハチの背を見せる場面は `props/markedbee`
- 置き方: `stages/farmland`（値 floor は grass、bench と lamps は none）の `on-the-path`、人は `on-the-path-beside`
- 撮り方: 人を狙い花を入れた全身の寄り（front）は顔が映るが、花は小さくハチは見分けにくい。ハチは物を狙う接写で見せる
- 時間: ハチは花の上で小さく揺れ続ける。飛び立たない

レーウェンフックが野原で花のハチをたとえに話す台本。このまま動く。

```json
{ "format": 2, "title": "花とミツバチ", "seed": 1,
  "stages": {"field": {"name": "野原", "like": "farmland", "values": {"floor": "grass", "bench": "none", "lamps": "none", "benches": 0, "bins": 0}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 44, "origin": {"white": 1}, "hair": {"kind": "bigCurls", "hat": "none"}, "wear": {"top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "shoulders": "none", "slung": "none"}}}],
  "props": [{"id": "beestem", "name": "花のミツバチ", "prop": "beestem"}],
  "scenes": [{ "id": "s1", "title": "花とミツバチ", "stage": "field", "time": "day", "seen": "as-film", "begins": {"at": {"antoni": "on-the-path-beside", "beestem": "on-the-path"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "antoni", "size": "whole", "with": "beestem", "from": "front"}, {"id": "e2", "do": "say", "who": "antoni", "text": "ダニが、馬の大きさだとします。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "beestem", "size": "close"}, {"id": "e4", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "antoni", "size": "whole", "with": "beestem", "from": "front"}, {"id": "e6", "do": "say", "who": "antoni", "text": "水の生き物は、このハチほどです。"}]}] }] }
```

- 夕方の野原にする: 場面の `time` を `"evening"` にする

<!-- 確かめた版 2-d0e950 -->
