# 机の上を指さす手と袖付きの腕

袖口から手が出て、指を伸ばす、つまむ、握るなどの形をとる。右手と左手を別々に置ける。現代の研究者が紙の上に線を引いたり、手袋をはめて車輪を扱ったりする手元の接写に使う。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 手元、手もと、腕、前腕、指先、人差し指、指差し、指さし、手のひら、筆記、書く手、作業手袋、hand、arm、finger、pointing、writing hand
- 向く: 研究者が机で図の一点を指す。技師が鉛筆で線を引く。作業員が両手で金属の縁を支える。
- 向かない: 書き手の全身まで映す場面なら、人物に `props/pen` を持たせる。
- 置き方: 原点は手首。回す前は指先が +y、手の甲が +z。机の接写用で1単位は10 cm。m 単位の物を持たせる時は、手と袖をまとめて0.1倍にする。
- 撮り方: 指の横から寄り、袖の切り口を画面の外に出す。手首の向きを決めてから指先を合わせる。
- 近い物: 鉛筆だけを机に置くなら `film/tabletop`。

`works/<作品名>/` に置くファイル。右手を実物大にして、指先の位置を少しずつずらす。

```json
{
	"format": "film",
	"needs": { "../../film/workbench/hand": ["hands", "reach"], "three": ["Box3", "Vector3", "Group"] },
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "make": { "$await": "=hands()" } } },
				{
					"let": {
						"who": {
							"seed": 61,
							"sex": 1,
							"age": 40,
							"costume": "today.office",
							"body": {},
							"look": { "skin": 0.28 },
							"wear": { "over": "none", "topColour": "#64705f", "watch": "none" }
						}
					}
				},
				{ "let": { "hand": "=make.hand(\"point\", who, { from: [0.2, 0.35, 1] })" } },
				["hand.root.scale.setScalar", 0.1],
				{ "set": { "hand.root.rotation.x": -1.95 } },
				{ "note": "自動で画角を決める見本用。全身のうち袖と手に使う頂点だけで大きさを測る。" },
				["hand.root.updateMatrixWorld", true],
				[
					"hand.root.traverse",
					{
						"$fn": ["part"],
						"do": [
							{
								"if": "part.isSkinnedMesh",
								"do": [
									{
										"let": {
											"points": "=Array.from(new Set(part.geometry.index.array), i => part.getVertexPosition(i, new Vector3()))"
										}
									},
									{ "set": { "part.boundingBox": "=new Box3().setFromPoints(points)" } }
								]
							}
						]
					}
				],
				{ "let": { "arm": "=new Group()" } },
				{ "set": { "arm.rotation.y": -1.95 } },
				["arm.add", "=hand.root"],
				["scene.add", "=arm"],
				{ "give": { "$fn": ["t"], "do": [["reach", "=hand", ["=0.02 * t", 0.035, 0]]] } }
			]
		}
	]
}
```

<!-- 確かめた版 bb0b37 -->
