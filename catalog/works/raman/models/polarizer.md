# 海面の反射を観察する手持ちの偏光筒

黒い短い筒の片端にくすんだ真鍮色の縁が付き、その外に小さな白い目印が出ている。筒を軸のまわりに回すと、目印の位置が変わる。1921年の船上でラマンが海面を調べる場面に使った形。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 偏光筒、観察筒、検光器、ニコルプリズム、偏光器、光学器具、回転する筒、海面の反射、polarizer、analyzer tube、Nicol prism
- 向く: 船べりで右目に筒を当て、外側の目印を指で回す。黒い筒と真鍮色の縁に寄る。
- 向かない: 水面の反射が弱まる視野は[海面のカット](../../../../works/raman/voyage.json)で組み合わせる。三脚に載った昔の天体望遠鏡を置く場面には `props/telescope`。
- 置き方: 原点は筒の中心。長軸は +y、真鍮色の縁も +y 側。長さ約14 cm、縁の外径約7 cm。
- 撮り方: 筒の端と胴を同時に見せる斜め前の寄りで、縁から出た目印が追える。

`works/<作品名>/` に置くファイル。筒を横に寝かせ、白い目印を2秒で4分の1回転させる。

```json
{
	"format": "film",
	"needs": {
		"../../film/workshop": [
			"workshop"
		],
		"../../works/raman/models/polarizer": [
			"polarizer"
		]
	},
	"gives": [
		"placed"
	],
	"do": [
		{
			"def": "placed",
			"takes": [
				"scene"
			],
			"do": [
				{
					"let": {
						"kit": "=workshop()",
						"tube": "=polarizer(kit)"
					}
				},
				[
					"tube.position.set",
					0,
					0.039,
					0
				],
				[
					"scene.add",
					"=tube"
				],
				{
					"give": {
						"$fn": [
							"t"
						],
						"do": [
							[
								"tube.rotation.set",
								"=Math.PI/2",
								0,
								0
							],
							[
								"tube.rotateY",
								"=Math.min(t/2,1)*Math.PI/2"
							]
						]
					}
				}
			]
		}
	]
}
```

<!-- 確かめた版 624de1 -->
