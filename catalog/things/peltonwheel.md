# おわん形の受け皿が並ぶ水車（ペルトン水車）と、ベルトをかける輪

黒い鉄の輪のふちに、おわんを二つずつ合わせた受け皿が並ぶ。となりに、ベルトをかける幅の広い輪。白っぽい角材の台に、軸で載っている。大人の背の1.5倍ほどの高さ。1890年ごろの発電所の物。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 水車、タービン、水力発電、羽根車、ペルトン、機械、water wheel、turbine、Pelton wheel
- 向く: 高い所から落ちた水が吹き出して輪を回す画。発電所で、水の力がベルトの輪へ移る様子を見せる画
- 向かない: 川の流れで回る木の水車（`models/commons/waterwheel.glb`）
- 置き方: 原点は床の上で、水車の輪のまんなか（軸は高さ1.52 m、x の向き）。ベルトの輪は+x の側
- 動き: `shaft` を回すと、水車とベルトの輪がいっしょに回る
- 水: 吹き出し口は `pours.at`（床から0.38 m、水車の下）で、+z へ吹く。水そのものは付いていない
- 近い物: `things/bipolar` は、この輪からベルトで回す発電機

`works/<作品名>/` に置くファイル。水車が回る。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"../../film/jointed": ["jointed"],
		"../../src/things/peltonwheel": ["peltonwheel"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{
					"let": {
						"wheel": "=jointed(peltonwheel({}, 1), { along: 2, rust: 0.2 })"
					}
				},
				["scene.add", "=wheel.object"],
				{
					"give": { "$fn": ["t"], "do": [["wheel.turn", "shaft", "=t * 4"]] }
				}
			]
		}
	]
}
```

- 木の台にする: 値を `{ frame: "walnut" }` にする

<!-- 確かめた版 25d373 -->
