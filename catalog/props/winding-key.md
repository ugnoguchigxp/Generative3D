# ぜんまいの鍵（顔ほどもある、巻くための大きなねじ）

二つの輪がちょうのように並んだ持ち手に、短い軸と角い先が付いた真鍮色の鍵。
幅と高さは約27 cmで、本物のぜんまいの鍵よりずっと大きい、見せるための作り物。

- 使える所: JSON の台本
- 別名: ぜんまいの鍵、ぜんまい、ゼンマイ、ねじ巻き、ねじ、大きな鍵、鍵、キー、からくりの鍵、機械仕掛け、ロボットの鍵、おもちゃの鍵、winding key、wind-up key、clockwork key
- 向く: 人が大きな鍵を見せて、相手が機械だと明かす場面。ぜんまいを巻いてと頼む場面
- 向かない: 鍵を差して回す動きを見せる場面（持つと置くだけで、鍵は回らない）
- 置き方: `stages/room`（机を無し（値 table を none）、幅8・奥行き7）の `floor-middle` で、人に初めから持たせる
- 撮り方: 手に持った接写で二つの輪と軸が見える（輪に指がかかる）。床に置いた物は、真横からは輪が重なって細く見える
- 近い物: 錠の付いた箱は `props/chest`（鍵が無くても開く）

女性がぜんまいの鍵を持って頼む台本。このまま動く。

```json
{"format": 2, "title": "ぜんまいの鍵", "seed": 1, "stages": {"heya": {"name": "部屋", "like": "room", "values": {"table": "none", "wide": 8, "deep": 7}}}, "cast": [{"id": "ann", "name": "みどり", "person": {"seed": 8, "sex": 0, "age": 30, "costume": "today.office"}}], "props": [{"id": "it", "name": "ぜんまいの鍵", "prop": "winding-key"}], "scenes": [{"id": "s1", "title": "ぜんまいの鍵", "stage": "heya", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "floor-middle", "it": "ann"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees"}, {"id": "e2", "do": "say", "who": "ann", "text": "ぜんまいを、巻いてもらえますか。"}]}, {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "it", "size": "close"}, {"id": "e4", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-6a4e1a -->
