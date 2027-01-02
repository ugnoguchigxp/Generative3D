# 高層ビルに囲まれた大きな都市公園（大芝生、並木道、噴水、湖の橋、南門）

石柱と鉄柵の南門から並木道がまっすぐ延び、石段と欄干の付いたテラスに噴水があり、その奥に湖と橋が見える。南門の西側には大芝生が広がる。
周りを高いビルが取り囲み、南門の向かいには横断歩道と店の街角がある。幅約320 m、奥行き約480 mの架空の公園で、舞台で描くと葉や水の映り込みまで出る写実の絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 都市公園、大きな公園、中央公園、セントラルパーク風の公園、ニューヨークの公園、ビルに囲まれた公園、都会のオアシス、urban park、Central Park
- 向く: 横断歩道を渡って公園の正門へ入る画。並木道や湖畔を歩く画。公園とまわりのビル群を空から見せる画
- 向かない: 台本で二人が立って話す公園の小道は `stages/city-park`（建物の無い公園）
- 置き方: 公園の中央が原点で、南門が +z（z = 240 m）。テラスと噴水は z = 30 m、地面は y = 0、湖の水面は −1.35 m
- 描き方: `src/stages/urban-park` の `urbanParkStage` で描く。時刻と天気は描く時に渡し、`inSeason` で紅葉の秋と葉の落ちた冬になる
- 噴水の値: fountain は翼の像の二段鉢 `bethesda`（初め）、段の鉢 `tiered`、輪の噴水 ring、緑の丸い石の湧水 `spring`
- 橋と街の値: `bridge` は白い鉄橋 `iron`（初め）か石橋 `stone`。`skyline` は高層街 `midtown`（初め）か住宅の塔の `uptown`
- 値: width は280〜420 m、length は420〜640 m、`lake` は0.8〜1.2、`trees` と `benches` は0.5〜1.5
- 撮り方: 目の高さで南門、並木道、噴水、橋が撮れる。斜め上からは木立と湖が、ずっと高い所からはビルに囲まれた緑の長方形が入る
- 近い物: 歩道と店先の街角は `algorithms/american-city/index`、噴水だけは `algorithms/fountain/index`

| `layout` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `balanced` | 標準の公園 | 普通の配置の公園、芝生と林が半々の公園、定番の都市公園、balanced park | 大芝生と木立がどちらもほどよく、湖が二つの入り江に広がる |
| `meadow` | 芝生の広い公園 | 大芝生の公園、草原のある公園、ピクニックの芝生、広い原っぱ、great lawn、meadow park | 南西の大芝生がひときわ広く、木はやや少ない |
| `woodland` | 林の多い公園 | 森のある公園、森林公園、緑の深い公園、雑木林の公園、woodland park | 木立が密に茂り、大芝生が小さい |

`works/<作品名>/` に置くファイル。地面と湖、南門、テラスと噴水、橋を、簡単な形の木と南門の向かいの街並みと一緒に置く。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"three/examples/jsm/loaders/GLTFLoader.js": ["GLTFLoader"],
		"../../src/algorithms/urban-park": ["urbanPark"],
		"../../src/algorithms/urban-park/land": ["terrace"],
		"../../src/stages/urban-park/meshes": ["field", "structures"],
		"../../src/algorithms/fountain": ["fountainPlan"],
		"../../src/stages/fountain-water": ["levels"],
		"../../src/parts/fountains/sculptures": ["sculptures"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "park": { "$": ["urbanPark", { "layout": "balanced" }, 41] } } },
				{ "let": { "ground": { "$": ["field", "=park"] }, "made": { "$": ["structures", "=park", {}] }, "paint": { "$": ["landmarkMaterial"] }, "whole": "=new T.Group()" } },
				{ "note": "地面の色は、道まで（負なら道の上）の距離 grid.dist で塗り分ける" },
				{ "let": { "tint": "=new Float32Array(park.grid.count * 3)" } },
				{ "for": "i", "from": 0, "below": "=park.grid.count", "do": [["tint.set", "=park.grid.dist[i] < 0 ? [0.45, 0.39, 0.3] : [0.15, 0.24, 0.07]", "=i * 3"]] },
				["ground.ground.setAttribute", "color", "=new T.BufferAttribute(tint, 3)"],
				["whole.add", "=new T.Mesh(ground.ground, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))"],
				["whole.add", "=new T.Mesh(ground.lake, new T.MeshStandardMaterial({ color: '#3d6f7e', roughness: 0.15, side: T.DoubleSide }))"],
				{ "note": "grounds は門、石のテラス、橋、ベンチ、街灯、岩。streetShape は南門の向かいの街区、cover は低木と下草" },
				{ "for": "shape", "of": "=[made.grounds, made.streetShape, made.cover]", "do": [["whole.add", "=new T.Mesh(shape, paint)"]] },
				{ "note": "木は簡単な形。葉の細かい木は、描く舞台 src/stages/urban-park が植える" },
				{ "let": { "crowns": "=new T.InstancedMesh(made.tops.geometry, paint, made.tops.count)" } },
				{ "set": { "crowns.instanceMatrix": "=made.tops.instanceMatrix" } },
				["whole.add", "=crowns"],
				{ "note": "南門の向かいの街区の奥のビルは、窓の無い素の形で置く。ほかの三方のビル群は置かない" },
				["whole.add", "=new T.Mesh(made.near.geometry, new T.MeshStandardMaterial({ color: '#b9a591', roughness: 0.85 }))"],
				{ "note": "テラスの噴水。天使の像は body に入らないので GLB を読む" },
				{ "let": { "fountain": { "$": ["fountainPlan", { "style": "=park.values.fountain" }, 41] }, "basin": "=new T.Group()" } },
				["basin.add", "=new T.Mesh(builtGeometry([{ shape: fountain.body, x: 0, y: 0, z: 0, turn: 0 }]), paint)"],
				["basin.add", "=new T.Mesh(levels(fountain), new T.MeshStandardMaterial({ color: '#4f8a94', roughness: 0.25, side: T.DoubleSide }))"],
				{ "for": "it", "of": "=fountain.figures", "do": [
					{ "let": { "loaded": { "$await": "=new GLTFLoader().loadAsync(sculptures[it.name].href)" } } },
					{ "let": { "figure": "=loaded.scene.children[0]" } },
					{ "set": { "figure.material": "=new T.MeshStandardMaterial({ color: new T.Color().setRGB(...it.colour, T.SRGBColorSpace), roughness: 0.6 })" } },
					["figure.position.set", "=...it.foot"],
					["figure.scale.setScalar", "=it.size"],
					{ "set": { "figure.rotation.y": "=it.turn" } },
					["basin.add", "=figure"]
				] },
				["basin.position.set", 0, "=terrace.n * terrace.rise", "=terrace.z"],
				["whole.add", "=basin"],
				{ "note": "湖の底が床（y = 0）より下がるので持ち上げる" },
				{ "set": { "whole.position.y": 4 } },
				["scene.add", "=whole"]
			]
		}
	]
}
```

- `"layout": "balanced"` を `"layout": "meadow"` にすると、南西の大芝生が広くなる。
- `"layout": "balanced"` を `"layout": "woodland"` にすると、木が増えて大芝生が小さくなる。

<!-- 確かめた版 fe585f -->
