# ニューヨーク　マンハッタンの高層ビル街（ミッドタウン、ダウンタウン、アップタウンの摩天楼の街区）

2016年のマンハッタンの街区を、歩道ごと1つ組む。値は地区の表で、中心部、南端、北側の住宅地の混ざり方を選ぶ。
1街区は東西約280 m、南北約61 mで、10階前後の棟から高さ200 m前後の塔までが並ぶ。窓と屋上の水槽まで作る。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 摩天楼、高層ビル街、超高層ビル、ビル群、大都会、都心、オフィス街、ニューヨークの街並み、マンハッタン、skyscrapers、New York City
- 向く: 現代のニューヨークや大都会の話の始めに、ビル街を空から引いて見せる画。都市の建て方や高さの決まりを説明する解説
- 向かない: 台本で今の町の通りに人が立つ場面は `stages/shopping-street`
- 置き方: 街区の中心が原点で、長い辺が x。歩道は y = 0（例は車道の深さ分の0.15 m上げる）。大きさは m のまま
- 街を並べる: 隣の街区は x に `long + avenue`、z に `deep + street` 離す。車道の面は付かないので別に敷く
- 色: 形は色を持たない。例は `scripts/nyc/finish` で材料ごとの色を付ける
- 作らない物: 名のある建物や特定の番地、1973年より前の建物。人と車も置かない
- 撮り方: 斜め上から引くと、塔の高さの違いと屋上が入る。真横からは手前の棟に奥が隠れる
- 近い物: 歩道と店先の街角は `algorithms/american-city/index`、橋と島の全体は `algorithms/manhattan/index`

| 値の名前 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `midtown` | ミッドタウン | マンハッタン中心部、ビジネス街、五番街のあたり、Midtown Manhattan | ガラスと石の塔が密に並び、ホテルや事務所も混じる中心部の街区 |
| `downtown` | ダウンタウン | ロウアー・マンハッタン、金融街のあたり、南端の商業地区、Lower Manhattan | 幅の広い敷地も混じり、暗い塔や明るい塔が立つ南端の街区 |
| `uptown` | アップタウン | 住宅街の高層マンション、タワーマンション、集合住宅街、Upper Manhattan | ほぼ住まいの棟で、れんが色や石の色の塔と屋上の水槽が並ぶ街区 |

`works/<作品名>/` に置くファイル。中心部の街区を、通りをはさんで3つ並べる。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/nyc": ["block", "districts", "meshOf"],
		"../../scripts/nyc/finish": ["finished", "finishes"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "town": "=new T.Group()", "paints": {} } },
				{ "for": "name", "of": "=Object.keys(finishes)", "do": [{ "set": { "paints[name]": "=new T.MeshStandardMaterial({ vertexColors: true, roughness: finishes[name].rough, metalness: finishes[name].metal * 0.5 })" } }] },
				{ "note": "通りをはさんで3街区。1街区は東西280 m、南北61 m" },
				{ "for": "i", "from": 0, "to": 2, "do": [
					{ "let": { "one": { "$": ["block", "=districts.midtown", "=41 + i"] } } },
					{ "for": "part", "of": { "$": ["finished", { "$": ["meshOf", "=one", "near"] }] }, "do": [
						{ "let": { "shape": "=new T.BufferGeometry()" } },
						["shape.setAttribute", "position", "=new T.BufferAttribute(part.position, 3)"],
						["shape.setAttribute", "normal", "=new T.BufferAttribute(part.normal, 3)"],
						["shape.setAttribute", "color", "=new T.BufferAttribute(part.colour, 3)"],
						["shape.setIndex", "=new T.BufferAttribute(part.index, 1)"],
						{ "let": { "mesh": "=new T.Mesh(shape, paints[part.finish])" } },
						["mesh.position.set", 0, 0.15, "=(i - 1) * (one.deep + one.street)"],
						["town.add", "=mesh"]
					] }
				] },
				["scene.add", "=town"]
			]
		}
	]
}
```

- `districts.midtown` を `districts.downtown` や `districts.uptown` にすると、その地区の混ざり方の街区になる。

<!-- 確かめた版 c1843c -->
