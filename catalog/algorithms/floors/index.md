# 床の張り方と跡を数で作る（れんが張り、寄木、畳の敷き方、じゅうたん、雪の足跡）

床を、張り方、面の手触り、色の柄、高さの重なりとして組む。四角い板やタイルの張り方を8通りから選び、雪、砂、泥には足跡を押し、じゅうたんには柄を織る。目地や細かい凹凸まで付く、写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 床の敷き方、床のパターン、舗装の模様、タイルの張り方、敷き詰める、床材、足あと、flooring pattern、tiling layout、footprints
- 向く: 作品で張り方の違う床を並べて見せる解説。雪や砂に足跡が続く画。柄のある敷物を床に敷いた画
- 向かない: 台本に床を小道具として置くなら `things/floor`。台本の敷物は `props/rug`
- 置き方: 面の中心が原点で、x が幅、z が奥行き。下の面が y = 0。例は描く側の床より少し上に置く
- 値: 張り方は `tableOf` の表になる。1ますの大きさ `unit`、目地の幅 `joint` と深さ `deep` は m
- 跡の値: 土は `snow`、`sand`、`mud` の3つ。深さは m で、歩く2点を `walked` に渡すと歩幅ごとの足跡が並ぶ
- 地面の起伏: `lands` は、人が敷いた面 `laid`、吹きだまり `drifts`、風の波 `ripples`、踏み荒らした土 `churned`

| `layings` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `rows` | 升目張り | 碁盤目、正方形のタイル、芋目地、grid tiles | 同じ大きさの四角が縦横に揃って並ぶ |
| `bricks` | れんが張り | 馬目地、煉瓦積みの模様、running bond | 横に長い四角が、段ごとに半分ずれて並ぶ |
| `herringbone` | 矢はず張り | ヘリンボーン、杉綾、herringbone | 細長い板が直角に組み合い、斜めの折れ線になる |
| `pairs` | 2枚組の市松 | 市松張り、二丁掛けの市松、two-strip parquet | 2枚組の板が、向きを縦横に替えて市松に並ぶ |
| basket | かご編み | 3枚組の市松、寄木の市松、バスケット張り、basket weave | 3枚組の板が、向きを縦横に替えて市松に並ぶ |
| `mats` | 畳の敷き方 | 四畳半の敷き方、風車敷き、tatami layout | 4枚の長方形が、小さな正方形の周りを回る |
| `pinwheel` | 大小の組み合わせ | 風車張り、ピンホイール、pinwheel tiles | 大きな正方形と小さな正方形が、少しずつずれて並ぶ |
| `mixed` | 乱尺張り | 大小混ぜの石張り、古い石畳、ashlar pattern | 大きさの違う四角が、すき間なく組み合う |

`works/<作品名>/` に置くファイル。れんが張りの床にキリムを敷き、隣に足跡の付いた雪を置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/floors": ["flat", "sheetOf", "outlineOf", "kilim", "gridOf", "lands", "walked", "trodden", "groundOf"],
		"../../src/parts/floors/three": ["floorValues", "floored", "floorGeometry"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "slab",
			"takes": ["surface", "tones", "shape"],
			"do": [
				{ "let": { "look": "=new T.MeshStandardMaterial()", "values": { "$": ["floorValues", "=surface", "=tones"] } } },
				["floored", "=look", "=surface", "=values.uniforms"],
				{ "give": "=new T.Mesh(floorGeometry(shape), look)" }
			]
		},
		{
			"def": "plate",
			"takes": ["wide", "long", "thick"],
			"do": [
				{ "let": { "edge": { "$": ["outlineOf", "=wide", "=long", 0.002] } } },
				{ "give": { "$": ["sheetOf", { "line": "=flat(long)", "half": "=edge.half", "stops": "=edge.stops", "thick": "=thick" }] } }
			]
		},
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "bricked": { "size": [2.4, 2.4], "corner": 0.002, "rough": 0.8, "pores": 0.4, "laid": { "by": "bricks", "unit": [0.12, 0.12], "joint": 0.01, "deep": 0.006, "bevel": 0.008, "varies": 0.25 } } } },
				{ "let": { "floor": { "$": ["slab", "=bricked", [[0.62, 0.36, 0.26], [0.62, 0.36, 0.26], [0.62, 0.36, 0.26], [0.62, 0.36, 0.26], [0.62, 0.36, 0.26], [0.62, 0.36, 0.26], [0.62, 0.36, 0.26], [0.78, 0.74, 0.68]], { "$": ["plate", 2.4, 2.4, 0.03] }] } } },
				{ "let": { "woven": { "size": [1, 1.5], "corner": 0.002, "rough": 0.95, "pores": 0.5, "sheen": 0.3, "plan": "=kilim(1, 1.5)" } } },
				{ "let": { "rug": { "$": ["slab", "=woven", [[0.55, 0.16, 0.14], [0.14, 0.16, 0.28], [0.7, 0.22, 0.16], [0.86, 0.66, 0.3], [0.9, 0.85, 0.72], [0.2, 0.4, 0.38], [0.14, 0.12, 0.14], [0.2, 0.2, 0.2]], { "$": ["plate", 1, 1.5, 0.008] }] } } },
				{ "set": { "rug.position.y": 0.031 } },
				{ "let": { "lies": { "$": ["gridOf", [2, 2.4], 0.012, { "$fn": ["x", "z"], "give": "=lands.drifts(x + 7, z + 5, 1) * 0.4" }] } } },
				{ "let": { "steps": { "$": ["walked", [-0.3, -1.1], [0.3, 1.1], { "$fn": [], "give": 0.5 }] } } },
				{ "let": { "trod": { "$": ["trodden", "=lies", "=steps", "snow", 0.1] } } },
				{ "let": { "fallen": { "size": [2, 2.4], "corner": 0, "rough": 0.7, "pores": 0, "through": 0.55, "heights": "=trod" } } },
				{ "let": { "snow": { "$": ["slab", "=fallen", [[0.9, 0.93, 0.96]], { "$": ["groundOf", "=trod", [2, 2.4], { "off": 0.002, "foot": 0.14 }] }] } } },
				{ "set": { "snow.position.x": 2.5 } },
				{ "let": { "whole": "=new T.Group()" } },
				["whole.add", "=floor", "=rug", "=snow"],
				{ "set": { "whole.position.x": -1.1, "whole.position.y": 0.01 } },
				["scene.add", "=whole"]
			]
		}
	]
}
```

- `"by": "bricks"` を `"by": "herringbone"` にすると、れんが張りが矢はず張りになる。
- `"kilim",` を `"kilim", "carpet",`、`kilim(1, 1.5)` を `carpet(1, 1.5, 3, true)` にすると、中央に大きな紋のあるじゅうたんになる。
- `"snow", 0.1` を `"sand", 0.035`、色 `[0.9, 0.93, 0.96]` を `[0.82, 0.69, 0.48]` にすると、浅い足跡の砂になる。

<!-- 確かめた版 5e13aa -->
