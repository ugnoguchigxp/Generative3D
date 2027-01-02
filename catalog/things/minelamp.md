# トンネルの中を照らす、四角いガラスの手さげランプ

灰色のブリキの枠に、四枚のガラス。中に小さな炎、上に煙突のような屋根と、手で持つ輪。高さ34 cm。1880年代の工事の人が手に持ったり、支えの柱にかけたりした油のあかり。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: ランプ、ランタン、カンテラ、灯油、手燭、提灯、明かり、照明、lantern、oil lamp、miner's lamp
- 向く: 暗いトンネルや坑道で、手もとだけが明るい画。壁や柱にいくつもかけて、奥へ続く明かりにする画
- 向かない: 机に置く、ほやの丸いランプ（`things/oillamp`）、頭に付ける電灯
- 置き方: 原点は底のまんなか。下げるときは、輪の上（`grips.one` の高さ0.34 m）を手やくぎに合わせる
- 灯り: 炎の形は光って見えるが、周りは照らさない。例のように点光源を足す
- 注意: 炎はゆれない。ゆらすときは、点光源の強さを変える

`works/<作品名>/` に置くファイル。ランプを置き、周りを照らす。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"../../film/jointed": ["jointed"],
		"three": ["PointLight"],
		"../../src/things/minelamp": ["minelamp"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "note": "炎のゆれは、点光源の強さで見せる" },
				{
					"let": {
						"lamp": "=jointed(minelamp({}, 1), { along: 1 }).object",
						"glow": "=new PointLight(0xffb866, 0.4, 6)"
					}
				},
				["glow.position.set", 0, 0.14, 0],
				["lamp.add", "=glow"],
				["scene.add", "=lamp"],
				{
					"give": {
						"$fn": ["t"],
						"do": [
							{
								"set": {
									"glow.intensity": "=0.4 + 0.05 * Math.sin(t * 9) * Math.sin(t * 5.3)"
								}
							}
						]
					}
				}
			]
		}
	]
}
```

- 真ちゅうの色にする: 値を `{ stuff: "brass" }` にする
- 消えたランプにする: 値を `{ lit: "out" }` にし、`glow` の行を消す

<!-- 確かめた版 4d0e27 -->
