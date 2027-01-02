# 深宇宙通信の地上局に立つ大型パラボラアンテナ

灰色の円筒形の建物に、白い大皿が載る。皿の前には四本の支柱に支えられた小さな反射鏡、背には放射状の骨がある。現代の深宇宙通信網をイメージした模型で、建物や架台の細部は想像。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 地球局、地上アンテナ、通信アンテナ、受信アンテナ、無線、電波、巨大アンテナ、NASA、DSN、Deep Space Network、dish antenna、satellite dish、parabolic antenna、ground station
- 向く: 地球の管制チームが火星探査車へ指令を送る。地上局が皿の向きと仰角を変えて探査機を追跡する。
- 向かない: 観測者が接眼部に目を当てて星を見る場面には `props/telescope`。
- 置き方: 原点は建物の底の中心。標準の皿の直径は34 m。方位0で +z を向き、正の方位で +x へ、正の仰角で上へ向く。角度はラジアン。
- 撮り方: 正面からは副反射鏡と四本の脚、横からは皿の傾きと架台が見える。

`works/<作品名>/` に置くファイル。皿を少しずつ上げながら方位を変える。

```json
{
	"format": "film",
	"needs": { "../../film/antenna": ["dishAntenna"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "dish": "=dishAntenna()" } },
				["scene.add", "=dish.object"],
				{ "give": { "$fn": ["t"], "do": [["dish.aim", "=0.16 * t", "=0.45 + 0.12 * t"]] } }
			]
		}
	]
}
```

<!-- 確かめた版 0d3cee -->
