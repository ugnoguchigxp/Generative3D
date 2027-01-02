# 二段の石かまどと揺れる薪の炎

まだら模様の大きな石が二段に重なり、手前の切れ目から黒い薪の端がのぞく。橙色の炎が揺れ、周囲の石の明るさも変わる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 石のかまど、竈、焚き口、薪火、石組み、火床、野外炊事、焚き火、炉、stone hearth、wood fire
- 向く: 野外炊事で、薪の先に立つ火と鍋を載せる石の面を示す。
- 向かない: 燃料が尽きて青い火が消える画には [`works/island-harvest/campfire`](campfire.md)。
- 置き方: 原点は石の輪の中心の地面。焚き口は +z。上段の平らな面は高さ25.2 cm。
- 撮り方: 正面の低い位置から炎と薪が見える。背面に回ると石が火を隠す。

`works/<作品名>/` に置くファイル。毎コマの秒数で炎と火明かりを動かす。

```json
{
	"format": "film",
	"needs": { "../../works/island-harvest/stone-fire": ["stoneHearth"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "jobs": "=[]" } },
				["stoneHearth", "=scene", "=jobs"],
				{
					"give": {
						"$fn": ["t"],
						"do": [{ "for": "tick", "of": "=jobs", "do": [["tick", "={t}"]] }]
					}
				}
			]
		}
	]
}
```

<!-- 確かめた版 e60e72 -->
