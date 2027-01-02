# 壺や器などの回転体と、板・曲がった棒を組む道具（ろくろと板）

壺や鉢のように回して作る形、好きな輪郭の板、線に沿って曲がる棒や管、ハートのような絵に厚みを付けた板を組む。
角は丸く、面はなめらかにつながる。色と置き場所は使う側で決める。大きさはメートルで、例は高さ30 cmほどの物を4つ並べる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 回転体、ろくろ、旋盤、押し出し、立体を作る道具、壺を作る、器を作る、花瓶を作る、曲げる、ねじる、lathe、extrude、sweep
- 向く: 既にある小道具に無い形の器、家具の部品、取っ手や管、飾り板を、値から作って並べる画
- 向く: 壺の胴の線や板の輪郭を、少しずつ変えた物を見比べる画
- 向かない: 台本で人が扱う器は `props/plate`、`props/table-vessel`、置いて見せる大きな壺は `props/paintedpot`。丸太、石積み、縄は `algorithms/works/index`
- 置き方: 原点は渡した数のとおり。回転体は y の軸のまわりにできる。板は伸ばす軸の向きに厚みが付くので、床より下に出る分は持ち上げる
- 使い方: `solid` で作った空の箱に部材を足し、`meshOf` で1つの形にする。材料や色を分ける所は箱を分ける
- 断面: `curve`（なめらかな線）、`rounds`（角の丸い直線）、`walled`（厚みのある器の壁）で、回転体や板の縁の形を作る
- 輪郭: `cornered`（角の丸い四角）、`oval`（円や楕円）、`sided`（点を並べた形）。線は `line`
- 注意: 太さや長さが0の部材、数でない値は止まる

| 値の名前 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `spun` | 回転体 | ろくろで回した形、壺、鉢、花瓶、器、こま、つまみ、lathe | 断面を縦の軸のまわりに回した、丸い胴の物 |
| `boxed` | 輪郭に沿う板 | 角の丸い板、天板、座面、台座、角丸の柱、rounded slab | 上から見て円や角の丸い四角で、縁も丸くできる厚い板や台 |
| `swept` | 道筋に沿う棒 | 曲がった管、取っ手、つる、注ぎ口、パイプ、sweep | 曲がった線に沿って伸び、太さが途中で変わる丸い棒や管 |
| `post` | まっすぐな丸棒 | 丸棒、脚、貫、棒、ロッド、rod | 両端の太さを別に選べる、斜めにも立つ丸い棒 |
| `block` | 面取りした箱 | 直方体、角材、ブロック、積み木、beveled box | 角を斜めに落とした、まっすぐな箱 |
| plate | 輪郭の板 | 切り抜いた板、多角形の板、矢印形の板、cut-out board | 並べた点の輪郭どおりに厚みを付けた、平らな板 |
| `raised` | 絵に厚みを付けた板 | ハート形の板、星形、立体のマーク、SVGの押し出し、extruded drawing | SVGの絵を厚くして縁を丸めた、穴もある浮き出た形 |
| `bent` | 足した形を曲げる | 曲げ、ねじれ、ねじった柱、そり、bend、twist | 四角い柱が上へ向かってねじれるように、できた形を曲げた物 |

`works/<作品名>/` に置くファイル。左から、赤土色の壺、緑の曲がった管、赤いハートの板、青いねじれた角柱が並ぶ。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/solid": ["solid", "spun", "swept", "boxed", "raised", "bent", "drawn", "meshOf", "curve", "walled", "cornered", "line"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "note": "箱に部材を足してから meshOf で形にする。箱ごとに色を分ける" },
				{ "let": { "meshOf3": { "$fn": ["box", "color"], "give": "=((shape) => new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(shape.position, 3)).setAttribute('normal', new T.Float32BufferAttribute(shape.normal, 3)).setIndex(Array.from(shape.index)), new T.MeshStandardMaterial({ color, roughness: 0.5 })))(meshOf(box))" } } },
				{ "let": { "jar": "=solid()", "tube": "=solid()", "heart": "=solid()", "twist": "=solid()" } },
				["spun", "=jar", "=walled(curve([[0, 0.006], [0.07, 0.006], [0.12, 0.1], [0.11, 0.18], [0.05, 0.25], [0.07, 0.31]], 32), 0.012)"],
				["swept", "=tube", "=line([[0, 0.02, 0], [0.09, 0.09, 0], [-0.07, 0.19, 0], [0.04, 0.31, 0]])", ["=(t) => 0.055 - 0.03 * t", "=(t) => 0.055 - 0.03 * t"], { "rows": 40, "sides": 20 }],
				["raised", "=heart", "=drawn('M 0 -0.13 C -0.22 0.02 -0.13 0.18 0 0.07 C 0.13 0.18 0.22 0.02 0 -0.13 Z', 0.001)[0]", [-0.03, 0.03], { "bevel": 0.015, "edges": { "steps": 4 } }],
				["boxed", "=twist", "=cornered(0.11, 0.11, 0.012)", "=curve([[0, 0], [0, 0.32]], 32)"],
				["bent", "=twist", "=([x, y, z]) => [x * Math.cos(5 * y) - z * Math.sin(5 * y), y, x * Math.sin(5 * y) + z * Math.cos(5 * y)]"],
				{ "let": { "row": "=[meshOf3(jar, '#b5653f'), meshOf3(tube, '#4f8a5b'), meshOf3(heart, '#c6413b'), meshOf3(twist, '#4a6f9c')]" } },
				{ "set": { "row[0].position.x": -0.48, "row[1].position.x": -0.16, "row[2].position.x": 0.17, "row[3].position.x": 0.47 } },
				{ "note": "ハートは原点より下に13 cm 伸びるので持ち上げる" },
				{ "set": { "row[2].position.y": 0.13 } },
				{ "for": "one", "of": "=row", "do": [["scene.add", "=one"]] }
			]
		}
	]
}
```

- 壺の断面を `[[0, 0.006], [0.07, 0.006], [0.1, 0.06], [0.13, 0.12], [0.14, 0.16]]` にすると、口の広い鉢になる。
- 管の指定に `"open": { "wall": 0.006, "deep": 0.3 }` を足すと、先に穴の開いた筒になる。
- ハートの絵の文字列を、星の角を結んだ直線の path にすると、星形の板になる。

<!-- 確かめた版 a54129 -->
