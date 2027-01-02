# 実在の車種の名前で呼ばれる車（ハチロク・ポルシェ911・GT-R・ステップワゴン・ランクル）

実在の5つの車種の寸法と特徴をまねた、実物大の車を1台ずつ組む。起き上がる前照灯、丸い尾灯、後ろへ滑る扉など、その車と分かる所が付く。実車を簡略にした形で、光る塗装と窓ガラスのある、写実寄りの絵。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 車、自動車、実在の車、車種、名車、実車、car、automobile
- 向く: その車の話をする場面で、実物大の一台を大写しにする画。車を並べて見比べる画。扉を開ける画
- 向かない: 台本で車を置く場面は `props/car`（この5種は選べない）。運転する人を見せる画は `props/drivingseat`
- 置き方: 原点は車体の真ん中の真下で、地面は y = 0。前は +z、左は +x。全長は約4.2 mから4.8 m
- 動き: 扉やボンネットは open で開ける。動く所の名前と、開き具合の0から1を渡す。`roll` は進んだメートルだけ車輪を回す
- 色: `carMaterials` に渡す名前で選ぶ。`white`、`silver`、`graphite`、`black`、`navy`、`wine`、`sand` など
- 注意: 実車を簡略にした形で、細部は実物と違う。会社の記章と文字は付かず、ナンバー板は無地
- 近い物: 昔の配達車は `algorithms/car/delivery-truck`

| `name` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `trueno-86` | スプリンタートレノ（AE86） | ハチロク、トレノ、AE86、トヨタ、Trueno | 前照灯が起き上がる、角張った2ドアの車 |
| `porsche-911` | ポルシェ911 | ポルシェ、911、Porsche | 丸みのある前照灯と、後ろへ下がる屋根、一文字の尾灯の車 |
| `gt-r` | 日産 GT-R | GTR、日産、ジーティーアール、Nissan | 丸い尾灯が四つ並び、後ろに羽のある大きな2ドアの車 |
| `step-wagon` | ホンダ ステップワゴン | ステップワゴン、ホンダ、Honda | 窓の広い、箱形のミニバン |
| `land-cruiser` | トヨタ ランドクルーザー | ランドクルーザー、ランクル、トヨタ、Land Cruiser | 角張った車高の高い車体の後ろに、予備の車輪を背負う四輪駆動車 |

`works/<作品名>/` に置くファイル。5台を横に並べ、ハチロクの前照灯を起こし、ステップワゴンの後ろの扉を滑らせる。

```json
{
	"format": "film",
	"needs": { "../../src/parts/cars/three": ["carMaterials", "sceneCar"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "names": ["land-cruiser", "porsche-911", "gt-r", "step-wagon", "trueno-86"], "paints": ["sand", "silver", "graphite", "white", "white"], "cars": [] } },
				{ "for": "i", "from": 0, "below": 5, "do": [
					{ "let": { "car": { "$": ["sceneCar", "=names[i]", { "$": ["carMaterials", "=paints[i]"] }] } } },
					{ "set": { "car.group.position.x": "=(i - 2) * 3" } },
					["scene.add", "=car.group"],
					["cars.push", "=car"]
				] },
				{ "def": "move", "takes": ["t"], "do": [
					{ "let": { "share": "=Math.max(0, Math.min(1, t))" } },
					["cars[4].open", "lamps", "=share"],
					["cars[3].open", "door2.L", "=share"]
				] },
				{ "give": "=move" }
			]
		}
	]
}
```

- `"paints"` の最後の `"white"` を `"wine"` にすると、ハチロクがえんじ色になる。

<!-- 確かめた版 b37313 -->
