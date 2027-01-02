# アメリカの街角（交差点の角の食料品店、れんがの建物、歩道の足場と仮設屋根）

交差点の角に緑と白の日よけの食料品店があり、歩道沿いに非常階段の付いたれんがの建物と店が並ぶ。工事の足場と緑の仮設屋根、屋台、地下鉄の入口、信号機、奥の高層ビルも見える。
現代のアメリカの大都市を思わせる架空の通りで、看板の字や窓の奥の棚まで作る写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: アメリカの街角、アメリカの街並み、ニューヨークの街角、マンハッタンの通り、ダウンタウンの通り、交差点の角の店、洋画の街、American street corner、New York street
- 向く: 交差点の角の店を向かいから見せる画。足場の下の歩道を通って店へ向かう画。昼と夜、雨の街角を見比べる画
- 向かない: 台本で人が話す今の通りは `stages/shopping-street`。空から見る高層ビル街は `algorithms/nyc/index`
- 置き方: 原点は角の店の、交差点側の角。大通りは +x、脇道は +z の側で、歩道は y = 0、車道は −0.15 m
- 描き方: `src/stages/american-city` の `americanCorner` で描くと、横断歩道、車線、街路樹も出る。時刻と天気は描く時に渡す
- 値: avenue は大通りの幅26〜40 m、`street` は脇道の幅20〜30 m、`cornerFloors` は角の棟の3〜6階、`door` は角から戸口まで3〜9 m
- 工事と文字: `sheds` を0にすると足場と仮設屋根が無くなる。`shopName` は店の看板、`streetName` と `avenueName` は角の標識の字
- 中と周り: 窓の奥は棚と灯りの見せかけで、店には入れない。人と車は置かない
- 撮り方: 向かいの歩道からは角の店と足場が入り、目の高さでは日よけと歩道が撮れる。高い所からは屋上と交差点が見える
- 近い物: 公園と街は `algorithms/urban-park/index`、西部劇の町の店は `algorithms/frontier/index`

| `district` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `market` | 商店と集合住宅の街 | 下町の商店街、れんがのアパート街、住まいと店の通り、neighborhood market street | 4〜6階のれんがの建物の下に、日よけの小さな店が並ぶ |
| `office` | オフィス街 | ビジネス街、会社のビル街、金融街のあたり、オフィスビルの通り、business district | 角の店の隣から、石とガラスの高いオフィスビルがそびえる |
| `loft` | ロフトの街 | 倉庫街、ソーホー風の街、工場を改装した建物、煉瓦の倉庫、loft district | 格子の大きな窓を持つ、幅の広いれんがの建物が続く |

`works/<作品名>/` に置くファイル。角の店と向かいの4街区を、看板の字と歩道の小物まで置く。外の街区、街路樹、横断歩道は入れない。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/american-city": ["americanCity"],
		"../../src/algorithms/american-city/fronts": ["cityShape"],
		"../../src/algorithms/station": ["wordsOn"],
		"../../src/parts/writing/load": ["lettersFor"],
		"../../src/parts/american-city/load": ["cityProps"],
		"../../scripts/nyc/finish": ["finished", "finishes"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "city": { "$": ["americanCity", { "district": "market" }, 41] } } },
				{ "note": "角と向かいの4街区だけを組み、外の街区と通りの果ての塔は置かない" },
				{ "let": { "close": { "...": "=city", "lots": "=city.lots.filter((it) => it.near)", "roads": { "...": "=city.roads", "outer": [] } } } },
				{ "let": { "made": { "$": ["cityShape", "=close"] }, "paint": { "$": ["landmarkMaterial"] }, "whole": "=new T.Group()" } },
				{ "def": "add", "takes": ["shape", "material"], "do": [
					{ "if": "shape.index.length", "do": [["whole.add", "=new T.Mesh(builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]), material)"]] }
				] },
				["add", "=made.shape", "=paint"],
				["add", "=made.panes", "=new T.MeshStandardMaterial({ color: '#9fb8c4', transparent: true, opacity: 0.25, roughness: 0.1, side: T.DoubleSide, depthWrite: false })"],
				{ "note": "店の看板、値札、標識の文字" },
				{ "let": { "letters": { "$await": { "$": ["lettersFor", "neat", "=made.lines.map((it) => it.words).join('')"] } } } },
				["add", { "$": ["wordsOn", "=made.lines", "=letters"] }, "=paint"],
				{ "note": "周りの建物は NYC のビル。材料ごとの色を付ける" },
				{ "let": { "looks": {} } },
				{ "for": "name", "of": "=Object.keys(finishes)", "do": [{ "set": { "looks[name]": "=new T.MeshStandardMaterial({ vertexColors: true, roughness: finishes[name].rough, metalness: finishes[name].metal * 0.5 })" } }] },
				{ "for": "block", "of": "=made.blocks", "do": [
					{ "note": "窓の幅が負の角は、妻壁などの印。そのまま色を付けると黒くなるので0にする" },
					{ "for": "i", "from": 0, "below": "=block.mesh.position.length / 3", "do": [{ "if": "block.mesh.extra.window.data[i * 4 + 1] < 0", "do": [["block.mesh.extra.window.data.fill", 0, "=i * 4 + 1", "=i * 4 + 4"]] }] },
					{ "for": "part", "of": { "$": ["finished", "=block.mesh"] }, "do": [
						{ "let": { "shape": "=new T.BufferGeometry()" } },
						["shape.setAttribute", "position", "=new T.BufferAttribute(part.position, 3)"],
						["shape.setAttribute", "normal", "=new T.BufferAttribute(part.normal, 3)"],
						["shape.setAttribute", "color", "=new T.BufferAttribute(part.colour, 3)"],
						["shape.setIndex", "=new T.BufferAttribute(part.index, 1)"],
						["shape.rotateY", "=block.quarter * Math.PI / 2"],
						["shape.translate", "=block.x", 0, "=block.z"],
						["whole.add", "=new T.Mesh(shape, looks[part.finish])"]
					] }
				] },
				{ "note": "信号機、街灯、屋台のまわりの小物は GLB。色は aPaint にある" },
				{ "let": { "props": { "$await": { "$": ["cityProps"] } } } },
				{ "for": "name", "of": "=Object.keys(props)", "do": [
					{ "let": { "here": "=city.props.filter((it) => it.name === name)", "model": "=props[name].near", "tint": "=model.getAttribute('aPaint')", "colour": "=new Float32Array(tint.count * 3)" } },
					{ "for": "i", "from": 0, "below": "=tint.count", "do": [["colour.set", "=[tint.getX(i) ** 2.2, tint.getY(i) ** 2.2, tint.getZ(i) ** 2.2]", "=i * 3"]] },
					["model.setAttribute", "color", "=new T.BufferAttribute(colour, 3)"],
					{ "let": { "many": "=new T.InstancedMesh(model, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide }), here.length)" } },
					{ "for": "i", "from": 0, "below": "=here.length", "do": [["many.setMatrixAt", "=i", "=new T.Matrix4().makeRotationY(here[i].turn).setPosition(...here[i].at)"]] },
					["whole.add", "=many"]
				] },
				{ "note": "車道は歩道より0.15 m低い。横断歩道や車線は、舞台 src/stages/american-city が描く" },
				{ "let": { "road": "=new T.Mesh(new T.PlaneGeometry(330, 230).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#4a4a4c', roughness: 0.95 }))" } },
				["road.position.set", "=city.roads.avenue / 2", -0.16, "=city.roads.street / 2"],
				["whole.add", "=road"],
				{ "set": { "whole.position.y": 0.2 } },
				["scene.add", "=whole"]
			]
		}
	]
}
```

- `"district": "market"` を `"district": "office"` にすると、隣の通りに高いオフィスビルが並ぶ。
- `"district": "market"` を `"district": "loft"` にすると、格子窓の大きなれんがの建物が並ぶ。

<!-- 確かめた版 4be62f -->
