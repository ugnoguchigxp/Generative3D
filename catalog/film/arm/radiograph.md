# 薬指に二つの指輪をはめた左手のX線模型

開いた左手の薬指に、幅の違う金色の輪を二つはめる。肌を透かすと、中手骨や指の骨と関節の間が見える。同じ模型から肌、骨、指輪の影を別々に取れる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 手のX線模型、レントゲンの左手、指輪のある手、薬指の二つの指輪、手の骨格模型、指骨、中手骨、蛍光板の骨影、hand radiograph、hand skeleton exhibit
- 向く: 科学館の実験台で、指輪をした手の外形と、骨・金属が写る像を見比べる。
- 向かない: ペンを握る手や指先を動かす芝居には、`film/workbench/hand` を使う。
- 置き方: 実験台の天面に原点を置く。指先は +y、手の甲は +z。透過像 `palm` はこの向きの正投影。
- 撮り方: 甲側の斜め上から寄ると、薬指を囲む二本の輪の幅と間隔が見える。

```json
{
	"format": "film",
	"needs": { "../../film/arm/radiograph": ["radiographicHand"] },
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{
					"let": {
						"hand": {
							"$await": "=radiographicHand({ seed: 1895, sex: -1, age: 56, costume: \"today.everyday\" })"
						}
					}
				},
				["scene.add", "=hand.object"],
				{
					"give": {
						"$fn": ["t"],
						"do": [["hand.show", "=1 - 0.86 * Math.min(1, Math.max(0, t - 1))", true]]
					}
				}
			]
		}
	]
}
```

<!-- 確かめた版 882f2c -->
