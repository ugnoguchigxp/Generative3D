# 幅、高さ、水の量、段を数で決めて、崖や滝つぼの形ごと組む滝

崖、落ちる水、滝つぼ、川、落石の形を数から作る。色や水の模様は作品の側で付ける。
元の値の組は高さ約2 mの庭の滝から高さ350 mの滝まで。下の例は段を白い筋が落ちる、高さ10 m、幅20 mの滝。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 滝の幅と高さを変える、滝の水の量を変える、自分で滝を作る、段を付けた滝を組む、崖と滝つぼの形、滝の水だけを置く、waterfall generator
- 向く: 架空の滝を幅や高さを決めて作り、まわりから見せる画。水が多いときと少ないときを見比べる解説
- 向かない: 台本で滝の前に人が立つ場面は `stages/waterfall`、板の橋が架かる山の沢は `stages/waterfall-basin`
- 置き方: 滝つぼの水面が y = 0、縁の上が y = 高さ。例の値の組は、水が +z へ落ちる
- 値: `fitted` で幅 `wide`、高さ `high`、水量 `flow`（m³/s）を別々に変える。今の大きさは `sizeOf` が返す
- 形の値: `ledges` は段、`lip` は縁の線、`banks` は両脇の崖、`talus` は落石の高さ、`pool` は滝つぼ、`springs` は湧き水
- 水だけ置く: `waterAt` は岩を作らず、水と滝つぼを、指定した場所と向きで返す。whole に渡すと一度に作る
- 返る部品: `cliff` 崖、`fallen` 落石、`sheet` `behind` 落ちる水、`pool` 滝つぼ、`spray` しぶきの位置、`foot` 水が落ちる所
- 水の動き: 形は動かない。水の頂点の `extra.water` は縁を出てからの秒なので、そこから時計を引いた値で模様を流す
- 注意: 写実的な水の塗り、霧、虹は形に含まれない。例の塗りは簡素で、滝つぼの縁は段々に見える
- 種類: 値の組 `waterfallKinds` の名前は、`stages/waterfall` の表の値 `falls` と同じ

`works/<作品名>/` に置くファイル。段のある値の組を幅20 m、高さ10 mに変え、崖と水と落石を置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/waterfall": ["waterfall", "waterfallKinds", "fitted"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "shapeOf",
			"takes": ["mesh"],
			"do": [
				{ "let": { "geometry": "=new T.BufferGeometry()" } },
				["geometry.setAttribute", "position", "=new T.BufferAttribute(mesh.position, 3)"],
				["geometry.setAttribute", "normal", "=new T.BufferAttribute(mesh.normal, 3)"],
				["geometry.setIndex", "=new T.BufferAttribute(mesh.index, 1)"],
				{ "give": "=geometry" }
			]
		},
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "base": { "$": ["fitted", "=waterfallKinds.steps", { "wide": 20, "high": 10, "flow": 8 }] } } },
				{ "note": "滝つぼ、上の川、両脇の崖は、見せる広さに縮める" },
				{ "let": { "form": { "...": "=base", "pool": 9, "river": [6, 0.03, 0.3], "banks": [[[-12, 1.2], [-15, 4]], [[12, 1.2], [15, 4]]] } } },
				{ "let": { "falls": { "$": ["waterfall", "=form", 7] }, "scenery": "=new T.Group()", "clock": { "value": 0 } } },
				{ "let": { "rock": "=new T.MeshStandardMaterial({ color: '#6d6a60', roughness: 0.95, side: T.DoubleSide })" } },
				["scenery.add", "=new T.Mesh(shapeOf(falls.cliff), rock)"],
				{ "for": "one", "of": "=falls.fallen", "do": [
					{ "let": { "stone": "=new T.Mesh(new T.DodecahedronGeometry(one.width * 0.56), rock)" } },
					["stone.position.set", "=one.at[0]", "=one.at[1]", "=one.at[2]"],
					["stone.scale.set", 1, "=one.tall", 0.85],
					{ "set": { "stone.rotation.y": "=one.yaw" } },
					["scenery.add", "=stone"]
				] },
				{ "note": "extra.water の2つ目は縁を出てからの秒。時計を引くと、模様が水と一緒に落ちる" },
				{ "let": { "water": { "$": ["new T.ShaderMaterial", {
					"uniforms": { "clock": "=clock" },
					"side": "=T.DoubleSide",
					"vertexShader": "attribute vec4 water; varying vec2 flow; void main(){ flow = water.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
					"fragmentShader": "varying vec2 flow; uniform float clock; float noise(vec2 p){ vec2 b = floor(p), f = smoothstep(0.0, 1.0, fract(p)); vec4 n = fract(sin(dot(b, vec2(1.0, 157.0)) + vec4(0.0, 1.0, 157.0, 158.0)) * 4375.65); return mix(mix(n.x, n.y, f.x), mix(n.z, n.w, f.x), f.y); } void main(){ vec2 u = vec2(flow.x * 2.5, (flow.y - clock) * 5.0); float w = noise(u) + 0.5 * noise(u * 2.3); float foam = smoothstep(0.75, 1.3, w + flow.y * 0.2); gl_FragColor = vec4(mix(vec3(0.07, 0.2, 0.24), vec3(0.8, 0.9, 0.93), foam), 1.0);\n#include <colorspace_fragment>\n }"
				}] } } },
				{ "for": "part", "of": "=[falls.sheet, falls.behind]", "do": [
					{ "let": { "geometry": "=shapeOf(part)" } },
					["geometry.setAttribute", "water", "=new T.BufferAttribute(part.extra.water.data, part.extra.water.size)"],
					["scenery.add", "=new T.Mesh(geometry, water)"]
				] },
				["scenery.add", "=new T.Mesh(shapeOf(falls.pool), new T.MeshStandardMaterial({ color: '#2f5a60', roughness: 0.25 }))"],
				["scenery.position.set", 0, 0.1, 0],
				["scene.add", "=scenery"],
				{ "give": { "$fn": ["t"], "do": [{ "set": { "clock.value": "=t" } }] } }
			]
		}
	]
}
```

- `"high": 10` を `"high": 25` にすると、高い滝になる。
- `"flow": 8` を `"flow": 60` にすると、水が厚くなり、段の上を丸く越えて落ちる。

<!-- 確かめた版 45e7fd -->
