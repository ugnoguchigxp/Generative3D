# 列車の網棚（座席の上の荷物棚）

壁に付ける細長い灰色の金属の棚。腕が棚の下から曲がって壁の下へ下り、手前は太い棒。初めの姿は長さ1.6 m、奥行き38 cmで、棒が何本も並ぶ。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 荷棚、汽車の棚、網棚、荷物棚、ラゲッジラック、電車の棚、車内の棚、手荷物置き場、壁の棚、バスの荷台、luggage rack、overhead rack、shelf
- 向く: 列車の座席の上にあるような荷棚を一つ、高い所に掛けて見せる画
- 向かない: 本を何段も並べる本棚は `props/bookcase`
- 置き方: 原点は腕の下端の高さで、奥行きの中央。壁の面が −z の端。例は高さ1.6 mに持ち上げる
- 値: `kind` は `bars`（棒）・`net`（網）・`glass`（ガラス）・board（板）。`wide` は長さ0.4〜4.8 m、`metal` は色と材料
- 撮り方: 斜め前の引きか寄りで棒と腕が見える。真正面は棒一本と腕だけに見える

`works/<作品名>/` に置くファイル。棒の荷棚を高さ1.6 mに一つ掛ける例。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"../../film/counting/kit": ["built"],
		"../../src/things/luggagerack": ["luggagerack"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "it": { "$": ["built", { "$": ["luggagerack", {}] }] } } },
				{ "set": { "it.position.y": 1.6 } },
				["scene.add", "=it"]
			]
		}
	]
}
```

<!-- 確かめた版 f6e57d -->
