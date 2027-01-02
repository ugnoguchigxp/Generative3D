# キュリオシティの傷んだ車輪を時期別に見比べる模型

アルミの車輪に開いた小さな穴、大きく裂けた薄板、折れた山形の突起を並べて比べられる。2014年6月の六輪では左右の前輪と中央輪に穴があり、後輪はへこみと擦り傷だけ。穴の数、形と位置は当時の写真を参考にした再現。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 車輪のひび、車輪の傷、火星の車輪、破れ、車輪の破損、亀裂、車輪の穴、損傷比較、摩耗、裂け目、折れたグローサー、左前輪、左中央輪、411日目、463日目、Sol 411、Sol 463、2017年3月、2021年8月、Curiosity wheel damage、wheel wear、cracked wheel、broken grouser
- 向く: 調査員が火星の走行写真を時系列で見比べる。技師が前輪と後輪の傷の差を点検する。
- 向かない: 穴の位置やへこみを自分で決めるときは `film/rover/wheel`。
- 置き方: 一輪ずつ車軸を x に合わせて中心を床から25 cm上げる。+z から見て左が411日目、右が463日目になるよう、二つの穴を手前に向ける。
- 注意: 日付ごとに別の状態を選ぶ。`june2014` だけは `film/rover/index` に渡す六輪一組で、ほかは一輪分。

| 状態 | 選ぶ場面 |
| --- | --- |
| `first`・`big` | 着陸から411日目の小さな穴と、463日目の大きな破れ。 |
| `june2014` | 2014年6月の左右三輪ずつ。前後の差を比べる。 |
| `march2017` | 2017年3月の左中央輪。突起が二本折れている。 |
| `lf2021` | 2021年8月の左前輪。突起の間をひびが横切る。 |

`works/<作品名>/` に置くファイル。最初の小さな穴と、大きく破れた穴を同じ縮尺で並べる。

```json
{
	"format": "film",
	"needs": { "../../film/rover/wheel": ["roverWheel"], "../../works/six-wheels/wheels": ["first", "big"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "a": "=roverWheel(first)", "b": "=roverWheel(big)" } },
				["a.object.position.set", -0.26, 0.25, 0],
				["b.object.position.set", 0.26, 0.25, 0],
				{
					"set": {
						"a.object.rotation.x": "=Math.PI / 2 - first.tears[0].angle",
						"b.object.rotation.x": "=Math.PI / 2 - big.tears[1].angle"
					}
				},
				["scene.add", "=a.object", "=b.object"]
			]
		}
	]
}
```

<!-- 確かめた版 07fecd -->
