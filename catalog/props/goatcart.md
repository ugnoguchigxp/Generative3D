# ヤギの車（雷神の二頭立ての荷車）

鉄の帯を巻いた木の箱に大きな車輪が二つ、竜の頭の飾り柱が立ち、白と茶の二頭のヤギがくびきと赤い引き綱で引く。幅2.6 m、長さ3 m。北欧神話の雷神の車をもとにした作り物。

- 使える所: JSON の台本
- 別名: ヤギ車、山羊の車、ヤギの馬車、二頭立ての車、荷車、戦車、神の車、雷神トールの車、北欧神話の乗り物、走る車、goat cart、wagon、Thor's chariot、chariot
- 向く: 二人が並んで車に立ち、尾根の山道を走って来る場面
- 向かない: 車に乗り込む、降りる動きを見せる場面（乗った姿で始め、降りた後は別の場面にする）
- 置き方: `stages/mountain-trail`（道筋は `along-path`）の `trail-start`。乗る人も同じ立ち位置、連れは隣に置く
- 撮り方: 走りは乗る人を狙う全身寄りを `front` から。止まった車の近い寄りは、板やヤギの背だけになりやすい
- 時間: 乗った人が道を進むと車ごと走る。秒速3.4 m で、車輪が回りヤギが駆ける
- 注意: 車で走る場面は組を1つだけにする
- 近い物: 乗って走る車はこれで、座ってハンドルを回すだけの席は `props/drivingseat`

二人がヤギの車に乗って、尾根の山道を走る台本。このまま動く。

```json
{"format": 2, "title": "ヤギの車で行く", "seed": 1, "stages": {"ridge": {"name": "尾根の山道", "like": "mountain-trail", "values": {"walk": "along-path"}}}, "cast": [{"id": "thor", "name": "トール", "person": {"seed": 7, "sex": 0, "age": 35, "costume": "medieval.northman"}}, {"id": "loki", "name": "ロキ", "person": {"seed": 9, "sex": 0, "age": 28, "costume": "medieval.northman"}}], "props": [{"id": "cart", "name": "ヤギの車", "prop": "goatcart"}], "scenes": [{"id": "s1", "title": "ヤギの車で行く", "stage": "ridge", "time": "day", "seen": "as-film", "begins": {"at": {"thor": "trail-start", "loki": "trail-start-beside", "cart": "trail-start"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "thor", "size": "whole", "from": "front"}, {"id": "e2", "do": "walk", "who": "thor", "to": "trail-end"}, {"id": "e3", "do": "walk", "who": "loki", "to": "trail-end-beside", "beside": "thor"}]}]}]}
```

<!-- 確かめた版 3-ee9e1a -->
