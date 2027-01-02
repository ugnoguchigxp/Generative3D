# 化石の発掘現場に広げる粘土の壁

黒褐色の土に細かな凹凸があり、薄い層の縁に沿って暗い割れ目が走る。正面の一部をくぼませると、掘り出した跡になる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 粘土層、地層の断面、土の断面、土壁、亀裂のある岩壁、岩肌、切羽、掘り跡、化石発掘、発掘図、clay wall、clay face、rock face、excavation、fossil bed
- 向く: 土に埋まった骨の周りだけを掘る場面。恐竜の全身骨格をいくつも並べ、見つかった場所を比べる模式図
- 向かない: 線路に沿って奥へ進む場面。天井と床も写すなら[木枠の坑道](index.md)
- 置き方: 原点は壁の中央。横が x、上が y、正面が +z。下の例は幅3 m、高さ2 m なので、中央を床から1 m 上げる
- 撮り方: +z 側から照らすと割れ目が見える。裏からは透け、真横からは薄い縁が見えるので、正面から外周が隠れるまで寄る
- 近い物: 骨は別に置く。ベルニサールの発掘図では[イグアノドンの骨格](../iguanodon/skeleton.md)を重ねる

中央を楕円形に掘り下げた壁を作る。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../film/mine/rock": ["clayWall"],
		"../../film/mine/surface": ["rockMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "note": "幅と高さ（m）、横と縦の分割数、種、表面の奥行きと明るさ" },
				{
					"let": {
						"shape": {
							"$": [
								"clayWall",
								3,
								2,
								228,
								152,
								1878,
								{
									"$fn": ["x", "y", "rough"],
									"do": [
										{ "let": { "pit": "=Math.exp(-3 * x * x - 12 * y * y)" } },
										{ "give": { "z": "=rough - 0.22 * pit", "light": "=1 - 0.35 * pit" } }
									]
								}
							]
						}
					}
				},
				{ "let": { "wall": "=new T.Mesh(shape, rockMaterial())" } },
				{ "set": { "wall.position.y": 1 } },
				["scene.add", "=wall"]
			]
		}
	]
}
```

- [多数の骨格を並べる例](../../../works/bernissart/mine.json)では、`dig` で幅46 m、高さ28 m の浅い起伏にして、骨格の後ろに置く

<!-- 確かめた版 463f1c -->
