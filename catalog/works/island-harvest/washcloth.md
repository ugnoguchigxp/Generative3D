# ひもに干した白と青の二枚の布

両端を結んだ細いひもが中央でたわむ。白い布と裾に濃い線が入った青い布が、洗濯ばさみで一枚ずつ留めてある。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 物干し、洗濯ひも、干した洗濯物、干し布、手ぬぐい、干したふきん、タオル、洗濯ばさみ、部屋干し、clothesline、washcloth
- 向く: 洗った布を干したあとを見せる。二枚の布を色で見分ける場面に使う。
- 向かない: 人が手に持って台を拭く動きには `props/dish-towel`。
- 置き方: 原点はひもの中央付近。結び目を含め幅約63 cm。布の裾は原点から約29 cm下で、壁に掛けるときは +z を室内に向ける。
- 撮り方: 正面からは左が白、右が青。真横からは二枚が重なる。
- 注意: 支柱や壁は別に用意し、ひもの両端に合わせる。

`works/<作品名>/` に置くファイル。床から1.52 mに物干しを置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["Group"],
		"../../works/island-harvest/library": ["prepare"],
		"../../works/island-harvest/washcloth": ["dryLine"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "release": { "$await": "=prepare()" } } },
				{
					"def": "at",
					"takes": ["x", "y", "z"],
					"do": [
						{ "let": { "g": "=new Group()" } },
						["g.position.set", "=x", "=y", "=z"],
						["scene.add", "=g"],
						{ "give": "=g" }
					]
				},
				{ "run": "=dryLine(at(0,1.52,0))" },
				{ "set": { "scene.userData.releaseGear": "=release" } }
			]
		}
	]
}
```

<!-- 確かめた版 1b6365 -->
