# 傘と柄の形を見比べるキノコの拡大模型

赤茶の丸い傘と、灰褐色で縁が波打つ平たい傘が並ぶ。傘の下には明るいひだが放射状に走り、柄の付き方が異なる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: きのこ、茸、菌類、シイタケ、ヒラタケ、傘、ひだ、柄、観察模型、mushroom、shiitake、oyster mushroom
- 向く: 理科の授業で、横から傘の厚さや柄の位置を比べる。
- 向かない: 林の地面を覆う植生には [`works/island-harvest/ground`](ground.md)。この模型で食用と有毒の判別を説明しない。
- 置き方: 一つの傘の幅は約35 cm。台から5 mm持ち上げ、中心を40 cm離して横に並べる。
- 撮り方: 低い正面からは傘の縁と柄、真上からは傘の輪郭が見える。

| `type` | 形と選び方 |
| --- | --- |
| `shiitake` | 高い茶色の丸い傘と中央の柄 |
| `oyster` | 灰褐色で縁が波打つ低い傘 |
| `moon` | 赤褐色で柄が片側に寄った傘 |
| `peel` | 黄土色の傘と黄みのある柄 |

`works/<作品名>/` に置くファイル。シイタケ型を左、ヒラタケ型を右に置く。

```json
{
	"format": "film",
	"needs": { "three": ["Group"], "../../works/island-harvest/mushroom": ["fungi"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{
					"def": "at",
					"takes": ["x", "y", "z"],
					"do": [
						{ "let": { "g": "=new Group()" } },
						["g.position.set", "=x", "=y", "=z"],
						["scene.add", "=g"],
						{ "give": "=g" }
					]
				},
				{ "run": "=fungi(at(-.20,.005,0),'shiitake')" },
				{ "run": "=fungi(at(.20,.005,0),'oyster')" }
			]
		}
	]
}
```

<!-- 確かめた版 03d4d2 -->
