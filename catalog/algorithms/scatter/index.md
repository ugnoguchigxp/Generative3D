# 物をまき散らす置き方（小石、岩、果物を地面に散らす4通り）

地面の上の、どこに、どの形を、どの大きさと向きで置くかを決める。1つだけ、積み重なりと転がった欠片、地面から顔を出した露頭、小さく散らした小石の4通りがあり、斜面では物が傾いて沈む。形は自分で渡すので、岩にも果物にもなる。例は面の平らな明るい色の絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 散布、まき散らす、ばらまく、散らばった物、ころがる小石、石ころを撒く、果物を散らす、地面に物を置く、scatter、strew、pebbles
- 向く: 地面に小石や果物が散らばった画。崩れて転がった岩や、地面から出た岩を置く画。傾いた土地に物をなじませて並べる画
- 向かない: 岩の形と表面の模様まで任せるなら、中でこの置き方を使う `algorithms/rock/index`。手に持つりんご一つは `props/apple`
- 置き方: `ground` に地面の高さを返す関数、`at` に中心の x と z、`across` に全体の幅（m）を渡す。場所は地面の高さに合わせて返る
- 形の決まり: 形は幅1で、足が y = 0 にあり、y = 0 より下の角が地面に埋まる。下に角が1つも無い形は止まる
- 三つの関数: `standing` は形から足と高さを測る。`scatter` は置く所の並びを返す。`lying` は1か所分の、形の中の点と向きを置いた後に直す
- まとめて描く: `meshOf` は置いた所の並びと形を1つの形にする。何度も同じ形を描くなら、並びのまま使う
- 注意: 置く物どうしの重なりは調べないので、近くの物はめり込む。急な斜面では置かれる数が減る
- 値: `shape` を指定すると1種類だけ置く。`heap` は `heaps` に積み重なった形が要る。同じ乱数の種なら同じ置き方

| `pattern` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `single` | 1つ置き | 単体、一個だけ、ぽつんと1つ、single | 中心に大きな物が1つ |
| `heap` | 積み重なり | 山積み、崩れた山、積もった岩、heap | 中心に積み重なった形が1つ、まわりに小さな欠片が2〜4個 |
| `outcrop` | 露頭 | 地面から出た岩、岩盤の頭、outcrop | 同じ向きに傾いた大小の塊が5〜8個、寄り集まる |
| `pebbles` | 小石まき | 小石、ばらまき、点々と散らばる、pebbles | 小さな物が14〜23個、丸い範囲に点々と散る |

`works/<作品名>/` に置くファイル。奥に灰色の岩で単体、積み重なり、露頭を、手前に赤と橙の果物をばらまく。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/rock": ["rock", "rockForms"],
		"../../src/algorithms/scatter": ["meshOf", "randomOf", "scatter", "standing"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "strewn",
			"takes": ["scene", "shapes", "colour", "values"],
			"do": [
				{ "let": { "places": { "$": ["scatter", { "...": "=values", "shapes": "=shapes.map((s) => standing(s))", "ground": "=() => 0" }, "=randomOf(values.seed)"] } } },
				{ "note": "heap の積み重なりの番号は shapes の続きなので、両方を1つに並べて渡す" },
				{ "let": { "shape": "=meshOf(places, [...shapes, ...(values.more || [])])", "geometry": "=new T.BufferGeometry()" } },
				["geometry.setAttribute", "position", "=new T.BufferAttribute(shape.position, 3)"],
				["geometry.setAttribute", "normal", "=new T.BufferAttribute(shape.normal, 3)"],
				["geometry.setIndex", "=new T.BufferAttribute(shape.index, 1)"],
				{ "let": { "mesh": "=new T.Mesh(geometry, new T.MeshStandardMaterial({ color: colour, roughness: 0.85, flatShading: true }))" } },
				{ "set": { "mesh.castShadow": true, "mesh.receiveShadow": true } },
				["scene.add", "=mesh"]
			]
		},
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "stones": "=[0, 1, 2, 3].map((seed) => rock(rockForms.granite, seed))", "piles": "=[11, 12].map((seed) => rock({ ...rockForms.basalt, heap: [7, 10] }, seed))" } },
				["strewn", "=scene", "=stones", "#8d8a84", { "pattern": "single", "at": [-2.3, -0.9], "across": 1.5, "seed": 7 }],
				{ "let": { "heap": { "$": ["scatter", { "pattern": "heap", "at": [0, -1], "across": 2.2, "shapes": "=stones.map((s) => standing(s))", "heaps": "=piles.map((s) => standing(s))", "ground": "=() => 0" }, "=randomOf(3)"] } } },
				{ "let": { "pile": "=meshOf(heap, [...stones, ...piles])", "heaped": "=new T.BufferGeometry()" } },
				["heaped.setAttribute", "position", "=new T.BufferAttribute(pile.position, 3)"],
				["heaped.setAttribute", "normal", "=new T.BufferAttribute(pile.normal, 3)"],
				["heaped.setIndex", "=new T.BufferAttribute(pile.index, 1)"],
				["scene.add", "=new T.Mesh(heaped, new T.MeshStandardMaterial({ color: '#77706a', roughness: 0.85, flatShading: true }))"],
				["strewn", "=scene", "=stones", "#a08e72", { "pattern": "outcrop", "at": [2.6, -0.9], "across": 2.2, "seed": 5 }],
				{ "note": "果物は、底が y = 0 より少し下になる球。小さく散らすと pebbles になる" },
				{ "let": { "ball": "=new T.SphereGeometry(0.5, 16, 12).translate(0, 0.46, 0)" } },
				{ "let": { "fruit": { "position": "=ball.attributes.position.array", "normal": "=ball.attributes.normal.array", "index": "=ball.index.array" } } },
				["strewn", "=scene", "=[fruit]", "#c8382c", { "pattern": "pebbles", "at": [-1.3, 1], "across": 3.2, "seed": 4 }],
				["strewn", "=scene", "=[fruit]", "#e8902a", { "pattern": "pebbles", "at": [1.3, 1], "across": 3.2, "seed": 9 }]
			]
		}
	]
}
```

<!-- 確かめた版 e842cf -->
