# 船を載せて坂の線路を上り下りする鉄の台車（インクラインの台車）

黒い鉄の台車。左右に三角の骨組みの低い壁が立ち、その間の木の床に、船を丸ごと載せる。車輪は8つで、壁の下に隠れて少しだけ見える。長さ9.2 m、大人の背より少し高い。明治の京都、蹴上の坂にあった物をもとにした。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 船台、舟運台車、インクライン、貨車、トロッコ、台枠、運搬車、boat cradle、incline carriage、inclined plane
- 向く: 荷を積んだままの船を、線路で坂の上へ引き上げる画。水の中から船が線路に乗って出てくる画
- 向かない: 人が押す小さなトロッコ、客や石炭を運ぶ車両
- 置き方: 原点は線路の上面の高さで、台車のまんなか。前後は z。レールの間隔は `gauge`（まんなかからまんなかまで2.51 m）に合わせる。船は `spots.keel` の高さ（0.67 m）に底を載せる
- 動き: 車輪は `axle-0` から `axle-3`。1 m 進むごとに 1/0.34 ラジアン回す
- 注意: 坂では、線路の傾きに合わせて全体を傾ける。床だけを水平に保つ仕掛けは無い
- 近い物: 載せる船は `things/cargoboat`、引く機械は `things/cablewinch`

`works/<作品名>/` に置くファイル。台車が線路の向きへ、行ったり来たりする。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"../../film/jointed": ["jointed"],
		"../../src/things/boatcart": ["boatcart"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{
					"let": {
						"cart": "=jointed(boatcart({}, 1), { along: 2, rust: 0.4 })"
					}
				},
				["scene.add", "=cart.object"],
				{
					"give": {
						"$fn": ["t"],
						"do": [
							{ "let": { "z": "=1.5 * Math.sin(t * 0.8)" } },
							{ "set": { "cart.object.position.z": "=z" } },
							{
								"for": "i",
								"from": 0,
								"below": 4,
								"do": [["cart.turn", "='axle-' + i", "=z / 0.34"]]
							}
						]
					}
				}
			]
		}
	]
}
```

- 灰色の今の姿にする: `boatcart` に渡す値を `{ stuff: "grey-body" }` にする

<!-- 確かめた版 9ba909 -->
