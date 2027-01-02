# 長さや幅、船底の平らさを数で決めて、胴の形を自分で組む小舟

川や池に浮かぶ小舟の胴の線を数で返す。面や色は作品の側で付ける。
丸い船底から平らな船底まで、舳先（へさき）と艫（とも）の反り上がりや幅を変えられる。元の値は長さ3.6 mから8.4 mの舟。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 舟の形を作る、舟の長さと幅を変える、舟の胴、船体の形、船底の形、舟の断面、舟の反り、舟の喫水、boat hull、hull shape
- 向く: 細長い舟や幅の広い舟を並べて違いを見せる解説。自分で色を付けた小舟を水に浮かべて進ませる画
- 向かない: 台本で舟を出し、屋根や帆、櫂の付いた姿で流す場面は `props/boat`、人が舟に座る場面は `stages/boat-seat`
- 置き方: 船底の一番低い所が y = 0、舳先は +z。長さの真ん中を z = 0 にし、水面は沈む深さ `draught` の高さに置く
- 組み方: `skinAt` に、艫から舳先への割合と、船底から縁への割合を渡すと、横への幅と高さが返る。前後の位置は長さから自分で決める
- 腰掛けや荷: `ribAt` が返す、その位置の半分の幅 `half` と縁の高さ `top` に合わせて置く
- 注意: 水面の板を置くと胴の中にも水が見えるので、`draught` より少し上に床を張る
- 値: `long` `wide` は長さと幅、`side` は船べり、bow `stern` は反り、`square` は両端の幅、`flat` は船底（0で丸、1で平ら）
- 形に効かない値: `high` は帆柱や屋根まで含めた高さの目安で、胴の線は変わらない
- 無い物: 甲板、屋根、帆、櫂、かじは返らない。動く部分も無いので、揺れや進みは全体を動かして付ける
- 種類: 値の組 `boats` の名前は、`props/boat` の表の値 `kind` と同じ

`works/<作品名>/` に置くファイル。手こぎの舟の元の値と、細長く平底にした舟を並べ、腰掛けを渡して水の上を進ませる。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/boat": ["boats", "ribAt", "skinAt"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "hull",
			"takes": ["own", "color"],
			"do": [
				{ "note": "艫 i = 0 から舳先 i = 18 まで、各位置を左の縁 k = -8 から右の縁 k = 8 まで通る" },
				{ "let": { "points": [], "faces": [] } },
				{ "for": "i", "from": 0, "to": 18, "do": [
					{ "for": "k", "from": -8, "to": 8, "do": [
						{ "let": { "at": "=skinAt(own, i / 18, Math.abs(k) / 8)" } },
						["points.push", "=Math.sign(k) * at.out", "=at.high", "=(i / 18 - 0.5) * own.long"]
					] }
				] },
				{ "for": "i", "from": 0, "below": 18, "do": [
					{ "for": "k", "from": 0, "below": 16, "do": [
						{ "let": { "a": "=i * 17 + k" } },
						["faces.push", "=a", "=a + 17", "=a + 1", "=a + 1", "=a + 17", "=a + 18"]
					] }
				] },
				{ "note": "両端は、断面を扇の形にふさぐ" },
				{ "for": "k", "from": 1, "below": 16, "do": [["faces.push", 0, "=k", "=k + 1", 306, "=306 + k + 1", "=306 + k"]] },
				{ "let": { "shell": "=new T.BufferGeometry()" } },
				["shell.setAttribute", "position", "=new T.Float32BufferAttribute(points, 3)"],
				["shell.setIndex", "=faces"],
				["shell.computeVertexNormals"],
				{ "let": { "boat": "=new T.Group()", "paint": "=new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: 0.7 })" } },
				["boat.add", "=new T.Mesh(shell, paint)"],
				{ "note": "水面の板は胴の中にも見えるので、沈む深さより少し上に床を張る" },
				{ "let": { "floor": [], "rows": [], "deck": "=own.draught + 0.02" } },
				{ "for": "i", "from": 0, "to": 18, "do": [
					{ "let": { "edge": "=Array.from({ length: 33 }, (_, k) => skinAt(own, i / 18, k / 32)).find((at) => at.high >= deck)" } },
					["floor.push", "=0.02 - edge.out", "=deck", "=(i / 18 - 0.5) * own.long", "=edge.out - 0.02", "=deck", "=(i / 18 - 0.5) * own.long"]
				] },
				{ "for": "i", "from": 0, "below": 18, "do": [["rows.push", "=i * 2", "=i * 2 + 2", "=i * 2 + 1", "=i * 2 + 1", "=i * 2 + 2", "=i * 2 + 3"]] },
				{ "let": { "boards": "=new T.BufferGeometry()" } },
				["boards.setAttribute", "position", "=new T.Float32BufferAttribute(floor, 3)"],
				["boards.setIndex", "=rows"],
				["boards.computeVertexNormals"],
				["boat.add", "=new T.Mesh(boards, new T.MeshStandardMaterial({ color: '#8d7454', side: T.DoubleSide, roughness: 0.9 }))"],
				{ "for": "t", "of": [0.3, 0.55], "do": [
					{ "let": { "rib": "=ribAt(own, t)" } },
					{ "let": { "seat": "=new T.Mesh(new T.BoxGeometry(rib.half * 2 - 0.12, 0.05, 0.24), new T.MeshStandardMaterial({ color: '#c9a06a' }))" } },
					["seat.position.set", 0, "=rib.top - 0.08", "=(t - 0.5) * own.long"],
					["boat.add", "=seat"]
				] },
				{ "give": "=boat" }
			]
		},
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "plain": "=boats.rowing" } },
				{ "let": { "slim": { "...": "=plain", "long": 6, "wide": 1, "flat": 1, "bow": 0.5 } } },
				{ "let": { "first": "=hull(plain, '#8a5a3a')", "second": "=hull(slim, '#3f6b73')" } },
				["first.position.set", -1.3, 0, 0],
				["second.position.set", 1.3, 0, 0],
				["scene.add", "=first", "=second"],
				{ "let": { "water": "=new T.Mesh(new T.PlaneGeometry(9, 12).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#4f7f86', transparent: true, opacity: 0.7, roughness: 0.3 }))" } },
				["water.position.set", 0, "=plain.draught", 0.6],
				["scene.add", "=water"],
				{ "give": { "$fn": ["t"], "do": [
					{ "set": { "first.position.z": "=t * 0.3", "second.position.z": "=t * 0.3", "first.position.y": "=0.02 * Math.sin(t * 2)", "second.position.y": "=0.02 * Math.sin(t * 2 + 1.5)" } }
				] } }
			]
		}
	]
}
```

- `"wide": 1, "flat": 1` を `"wide": 2.2, "flat": 0` にすると、右の舟が幅の広い丸底になる。
- `"bow": 0.5` を `"bow": 1.2` にすると、右の舟の舳先が高く反り上がる。

<!-- 確かめた版 36af24 -->
