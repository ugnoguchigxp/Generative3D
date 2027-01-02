# ヴェネツィアの町並み（運河、階段の石橋、教会前の広場、大運河）

色とりどりの家と赤茶の瓦屋根の間を緑の運河が通り、鉄の欄干の階段橋が架かる。井戸のある石畳の広場に、教会と鐘楼が立つ。
果物とガラス器の店先もある、ヴェネツィアを参考にした架空の町。町全体は東西約215 m、南北約200 mで、細部まで作る写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: ヴェネツィア、ヴェネチア、ベニス、ベネチア、水の都、運河の町、水路の町、イタリアの水辺の町、Venice、Venezia、canal city
- 向く: ヴェネツィアの話の始めに運河と屋根を空から引いて見せる画。水上から大運河越しの家並み。教会前の広場や果物屋の店先の背景
- 向かない: 台本で人が立って話す場面は `stages/venice`。中国の水郷は `stages/water-town`
- 置き方: 原点は広場の西の橋の下。水面は y = 0、石畳は0.9 m。小運河は z の向きで、大運河は +z の側、教会の広場は +x の側
- 台本の舞台との選び分け: 人の芝居は台本の舞台、町の全体や空からの画はこの町
- 中と周り: 家の窓と戸は開かず、室内は無い。水面は形に入らないので、平らな板などで別に敷く
- 小物: 黒いゴンドラが運河に浮かぶ。井戸、灯り、果物やガラス器は `goods` で置き、店の看板と品札は `shopSigns` で足す
- 値: canal は小運河の幅（8〜14 m）、`grand` は大運河の幅（35〜55 m）、quay は東岸の道幅（0か1.5〜5 m）、`mansions` は館の割合、`tide` は水位
- 撮り方: 斜め上から引くと運河の筋、緑の丸屋根と鐘楼が入る。橋や店は目の高さまで寄って撮る
- 近い物: オランダの切妻の家と運河は `algorithms/european-town/index` の `amsterdam`

| `districts` の値 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `rio` | 小運河の町 | 小運河、細い水路、裏の運河、リオ、rio、small canal | 細い運河の東岸に道が無く、家の戸口の石段が水へ直接下りる |
| `quay` | 岸道の町 | 岸道、河岸の通り、運河沿いの道、フォンダメンタ、fondamenta、quayside | 運河が広く、東岸に石畳の道が通って、人が水ぎわを歩ける |
| `grand` | 大運河の館の町 | 大運河、カナル・グランデ、貴族の館、パラッツォ、Grand Canal | 尖ったアーチの連窓とバルコニーを持つ館が、水辺と広場に多く並ぶ |

`works/<作品名>/` に置くファイル。小運河の町を丸ごと置き、水面の板を敷く。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/venice": ["venice", "batches"],
		"../../src/parts/venice/three": ["aged", "goods", "shopSigns", "loadVeniceModels"],
		"../../src/parts/grounds/shape": ["builtGeometry"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "town": { "$": ["venice", { "district": "rio" }, 41] } } },
				{ "let": { "stock": { "$await": { "$": ["loadVeniceModels"] } } } },
				{ "let": { "paint": { "$": ["aged", "=town.values.tide"] }, "whole": "=new T.Group()", "items": [] } },
				{ "for": "block", "of": { "$": ["batches", "=town"] }, "do": [
					["whole.add", "=new T.Mesh(builtGeometry([{ shape: block.shape, x: 0, y: 0, z: 0, turn: 0 }]), paint)"],
					["items.push", "=...block.props"]
				] },
				["whole.add", "=goods(items, stock).props"],
				{ "for": "sign", "of": { "$": ["shopSigns", "=town"] }, "do": [["whole.add", "=sign"]] },
				{ "note": "水面は町の形に入らないので、平らな板を敷く。町の範囲は東西210 m、南北約200 m" },
				{ "let": { "sea": "=new T.Mesh(new T.PlaneGeometry(210, 200).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#3f7268', roughness: 0.2 }))" } },
				["sea.position.set", 0, "=town.values.tide", 25],
				["whole.add", "=sea"],
				{ "note": "見本の床（y = 0）に水面が重ならないように、少し持ち上げる" },
				{ "set": { "whole.position.y": 0.4 } },
				["scene.add", "=whole"]
			]
		}
	]
}
```

- `"district": "rio"` を `"district": "quay"` にすると、運河が広がって東岸に石畳の道が通る。
- `"district": "rio"` を `"district": "grand"` にすると、尖ったアーチの窓の館が増える。

<!-- 確かめた版 e310b0 -->
