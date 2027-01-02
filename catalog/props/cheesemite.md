# チーズのダニの拡大模型（もっと小さな生き物との大きさ比べ）

チーズの皮のかけらに、クリーム色の胴と茶色の脚を持つ大きなダニが乗る。前の淡い輪の中に青緑の小さな生き物が一つある。
レーウェンフックがダニと大きさを比べた話が元で、形は図のための作り物。横1.5 m、高さ0.9 mと大きい簡素な絵柄。

- 使える所: JSON の台本
- 別名: チーズのダニ、チーズダニ、ダニ、コナダニ、節足動物、微生物、小さな生き物、拡大模型、大きさ比べ、レーウェンフック、顕微鏡の話、mite、cheese mite、animalcule
- 向く: 水の生き物はチーズのダニよりずっと小さいと話す場面。身近な小さい虫を大きくして見せ、さらに小さい生き物がいると教える画
- 向かない: ダニの体を小さな生き物で埋めて数を見せる図は `props/mitefill`
- 置き方: `stages/room`（値 table は none、幅12、奥行き10、高さ4）の床の `floor-middle`、人は `floor-middle-beside`
- 撮り方: 人を狙い、この物を入れた全身の寄りを front で撮ると顔と全体が映る。2拍目のように物を狙う膝までの寄りなら全体と輪が入る
- 注意: 胸までの寄りは輪の下が切れ、接写は体の一部だけになる
- 時間: 動かない。手に取ることもできない

レーウェンフックがダニの模型を示して話す台本。このまま動く。

```json
{ "format": 2, "title": "チーズのダニ", "seed": 1,
  "stages": {"study": {"name": "仕事部屋", "like": "room", "values": {"table": "none", "wide": 12, "deep": 10, "high": 4}}},
  "cast": [{"id": "antoni", "name": "レーウェンフック", "person": {"seed": 1632, "sex": 1, "age": 44, "origin": {"white": 1}, "hair": {"kind": "bigCurls", "hat": "none"}, "wear": {"top": "shirtVest", "over": "surcoat", "bottom": "breeches", "shoes": "loafers", "tights": "white", "necklace": "cravat", "shoulders": "none", "slung": "none"}}}],
  "props": [{"id": "cheesemite", "name": "チーズのダニ", "prop": "cheesemite"}],
  "scenes": [{ "id": "s1", "title": "チーズのダニ", "stage": "study", "time": "day", "seen": "as-film", "begins": {"at": {"antoni": "floor-middle-beside", "cheesemite": "floor-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "antoni", "size": "whole", "with": "cheesemite", "from": "front"}, {"id": "e2", "do": "say", "who": "antoni", "text": "これは、チーズの皮にいるダニです。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "cheesemite", "size": "knees"}, {"id": "e4", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "antoni", "size": "whole", "with": "cheesemite", "from": "front"}, {"id": "e6", "do": "say", "who": "antoni", "text": "水の生き物は、これより、ずっと小さい。"}]}] }] }
```

- 2拍目を全身の寄りにする: 2拍目の `size` を `"whole"` にすると、模型が少し小さく映り、人の体が多く入る

<!-- 確かめた版 1-39eb19 -->
