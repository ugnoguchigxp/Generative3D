# 青い炎が消える卓上ガスコンロ

四つの黒い五徳の間に青い火が輪を作る。白っぽいケースの手前に丸いつまみがあり、炎は短くなって消える。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: カセットコンロ、ガス台、一口コンロ、卓上こんろ、五徳、ガス切れ、失火、青い火、バーナー、gas stove、burner
- 向く: 調理中に火が弱まり、使っていたコンロの火が消える瞬間を映す。
- 向かない: 薪が燃え続ける屋外の炉には [`works/island-harvest/stone-fire`](stone-fire.md)。
- 置き方: 原点は火口の真下。つまみは +z、ケースは +x。右側の張り出しを含め幅約39 cm。
- 撮り方: 少し上から火口を見下ろすと、五徳の間に青い炎が並ぶ。

`works/<作品名>/` に置くファイル。4秒のうち、約1.1秒から火が弱まり約2.1秒で消える。

```json
{
	"format": "film",
	"needs": { "../../works/island-harvest/campfire": ["burner"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "jobs": "=[]" } },
				["burner", "=scene", "=jobs"],
				{
					"give": {
						"$fn": ["t"],
						"do": [{ "for": "tick", "of": "=jobs", "do": [["tick", "={t,u:t/4}"]] }]
					}
				}
			]
		}
	]
}
```

<!-- 確かめた版 cf24e9 -->
