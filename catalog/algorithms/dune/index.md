# 砂丘の地形（砂漠の砂の山と風の波）

風が作った砂丘の峰が何本も並ぶ、数 km の砂地を置く。なだらかな風上の面と、急な風下の面があり、峰はうねる。砂だけで、草や木や人は無い。砂色は例の塗り分けで、なめらかな面の地形模型のような絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 砂丘、砂漠、砂の山、砂の海、大砂丘、砂の地形、デューン、dune、dunes、desert、sand sea
- 向く: 砂漠の広さを空から見せる画。砂丘の形の違いや風向きを説明する図
- 向かない: 台本で人が砂の道を歩く場面は `stages/sand-road`
- 置き方: 原点は正方形の真ん中。一辺は `metres`、升は `cells`。端は反対側とつながり、並べると継ぎ目が無い
- 風向き: 風は +x へ吹く。影になる急な面が、峰の +x 側に出る
- 大きさ: 峰の間（`swells` の `length`）は、10升ぶんから一辺の半分まで。低い砂丘は一辺を1200 m ほどにする
- 色: 返るのは高さだけ。例は砂色を塗り、左からの低い日の明暗を色に入れる
- 陰影: 頂点の法線を付ける
- 撮り方: 斜め上から見下ろすと峰の並びが分かる。横からは起伏が低く見える
- 注意: 三日月の砂丘も、峰は端から端まで続く。三日月が一つずつ離れた砂丘は作れない

| `duneKinds` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `waves` | 波の砂丘 | 横列砂丘、transverse dune | 長く高い峰が、うねりながら並ぶ砂丘 |
| `backs` | 大きな背の砂丘 | 巨大砂丘、サハラ、draa | 広く高い背の上に、小さな波が載った砂丘 |
| `crescents` | 三日月の砂丘 | バルハン、三日月砂丘、barchan | 波の砂丘より間の詰まった峰が、弓なりに曲がりながら並ぶ砂丘 |
| `low` | 低い砂丘 | 小さな砂丘、砂の波、low dune | 大きな砂丘の間にある低い起伏 |

`works/<作品名>/` に置くファイル。一辺4500 m の砂地に、三日月の砂丘を置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/dune": ["dune", "duneKinds", "heightAt"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "land": { "$": ["dune", { "...": "=duneKinds.crescents", "metres": 4500, "cells": 256 }, 7] } } },
				{ "note": "升の中心に頂点を置き、高さは heightAt で読む" },
				{ "let": { "wide": "=land.metres * (1 - 1 / land.cells)", "shape": "=new T.PlaneGeometry(wide, wide, land.cells - 1, land.cells - 1).rotateX(-Math.PI / 2)", "at": "=shape.getAttribute('position')" } },
				{ "for": "i", "from": 0, "below": "=at.count", "do": [["at.setY", "=i", "=heightAt(land, at.getX(i), at.getZ(i))"]] },
				{ "note": "法線が無いと、斜面の陰影が出ず、形が読めない" },
				["shape.computeVertexNormals"],
				{ "let": { "way": "=shape.getAttribute('normal')", "tint": "=new T.BufferAttribute(new Float32Array(3 * at.count), 3)", "sand": "=new T.Color('#d2a468')", "lamp": "=new T.Vector3(-0.8, 0.4, 0.45).normalize()" } },
				{ "note": "低い日の明暗を色に入れ、どの明かりでも峰が読めるようにする" },
				{ "for": "i", "from": 0, "below": "=at.count", "do": [
					{ "let": { "c": "=sand.clone().multiplyScalar(0.4 + 1.1 * Math.max(0, way.getX(i) * lamp.x + way.getY(i) * lamp.y + way.getZ(i) * lamp.z))" } },
					["tint.setXYZ", "=i", "=c.r", "=c.g", "=c.b"]
				] },
				["shape.setAttribute", "color", "=tint"],
				{ "let": { "it": "=new T.Mesh(shape, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))" } },
				{ "note": "低い所が床と重ならないように、少し持ち上げる" },
				{ "set": { "it.position.y": 2 } },
				["scene.add", "=it"]
			]
		}
	]
}
```

- `duneKinds.crescents` を `duneKinds.waves` にすると、長い峰が並ぶ砂丘になる。
- `duneKinds.crescents` を `duneKinds.backs` にすると、広い背の上に小さな波が載る砂丘になる。
- `duneKinds.crescents` を `duneKinds.low`、`"metres": 4500` を `"metres": 1200` にすると、低い砂丘の峰が並ぶ。

<!-- 確かめた版 5d968f -->
