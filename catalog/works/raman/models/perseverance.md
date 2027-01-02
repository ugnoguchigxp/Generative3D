# 腕先に観測機器を載せた火星探査車パーサヴィアランス

黒い六つの車輪が銀白色の車体を支え、上には背の高いマスト、前には折れ曲がった腕が伸びる。腕の先には黒い箱型の観測機器が並ぶ。NASA / JPL の公開模型を映像向けに軽くした。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: パーサヴィアランス、パーサビアランス、マーズ2020、火星探査車、火星ローバー、ジェゼロ・クレーター、シャーロック、SHERLOC、Perseverance、Mars 2020、Mars rover
- 向く: 赤土に止まった探査車の全景を見せる。車の前へ回って、岩を調べる腕先の観測機器に寄る。
- 向かない: 腕を伸ばし直したり車輪を走らせたりする芝居には、別途動きを付ける必要がある。走行の仕組みを見せる例は `film/rover/index` のキュリオシティ。
- 置き方: 床の高さに模型の原点を置く。観測腕を地面に向けず、模型に入っている固定姿勢で使う。
- 撮り方: 斜め前の引きでマスト、車輪、腕を一緒に見せる。観測機器は腕の先に向けて寄る。
- 出典: NASA / Jet Propulsion Laboratory の公開3D模型。[模型の出典と加工記録](../../../../spec/.archived/theater-raman-2026-12-29.md)

`works/<作品名>/` に置くファイル。入っている姿勢のまま探査車を床に置く。

```json
{
	"format": "film",
	"needs": {
		"../../works/raman/models/perseverance": [
			"loadPerseverance"
		]
	},
	"gives": [
		"placed"
	],
	"do": [
		{
			"async": "placed",
			"takes": [
				"scene"
			],
			"do": [
				{
					"let": {
						"rover": "=await loadPerseverance()"
					}
				},
				[
					"scene.add",
					"=rover"
				]
			]
		}
	]
}
```

<!-- 確かめた版 21825c -->
