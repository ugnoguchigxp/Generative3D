# 炭水車を引く蒸気機関車（米国の4-4-0形と日本のD51形）

円筒形のボイラーの下で、スポークのある動輪と連結棒が動く。米国型には高い煙突、木の運転室、先頭の斜めの排障器がある。D51形は先輪1軸、動輪4軸、従輪1軸で、運転室と炭水車は黒い。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 蒸気機関車、汽車、SL、デゴイチ、D51、4-4-0、動輪、炭水車、steam locomotive、steam engine、American locomotive
- 向く: 運河の横を走る蒸気機関車や、機関車の脇から動輪と連結棒を見せる場面。
- 向かない: 車内で旅客や運転士を撮る場面には `algorithms/cabins/index`。
- 置き方: 前は +x、原点は線路上面の先頭。米国型は軌間1.435 mで長さ15.5 m。D51形は軌間1.067 mで長さ19.73 m。
- 撮り方: 真横で動輪と連結棒、斜め前で煙室扉と前照灯が見える。
- 近い物: [鉄道車両の模型](../../../props/train-model.md)の `steam` はC62を基にした展示用。

| 値 | 姿 |
| --- | --- |
| `japanese: false`（初め） | 1880年代の米国型4-4-0。前の小車輪が2軸、後ろの動輪が2軸 |
| `japanese: true` | 日本のD51標準形。前から小車輪1軸、動輪4軸、小車輪1軸 |

`works/<作品名>/` に置くファイル。米国型とD51形を横に置き、走行距離を渡して輪を回す。

```json
{
	"format": "film",
	"needs": {
		"../../works/uphill-boat/models/steam-locomotive": ["steamLocomotive"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "us": "=steamLocomotive({})", "jp": "=steamLocomotive({ japanese: true })" } },
				["us.object.position.set", -1, 0, 4],
				["jp.object.position.set", 1, 0, -4],
				["scene.add", "=us.object", "=jp.object"],
				{
					"give": {
						"$fn": ["t"],
						"do": [["us.roll", "=t * 3"], ["jp.roll", "=t * 3"]]
					}
				}
			]
		}
	]
}
```

<!-- 確かめた版 6b8414 -->
