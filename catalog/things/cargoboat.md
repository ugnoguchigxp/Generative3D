# 荷物を積んだ、細長い木の船（明治の運河の荷船）

こげ茶色の、浅くて細長い木の船。まんなかに荷を積み、前と後ろは板の床。荷は、縄をかけた白っぽい布の山か、積んだ米俵か、何も無しを選ぶ。長さ13.4 m、幅は両手を広げた大人より少し広い。帆もエンジンも無い。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 和船、荷船、川船、高瀬舟、運搬船、貨物船、小舟、三十石、barge、cargo boat、river boat
- 向く: 運河や川で荷を運ぶ画。船を台車に載せて坂を上げる画
- 向かない: 海を行く帆のある船、人だけが乗る小さな舟
- 置き方: 原点は船の底のまんなかで、前は+z。水に浮かべるときは、水面より `draught`（0.32 m）だけ底を下げる
- 人: 船頭は `spots.bow`（前）か `spots.stern`（後ろ）の板に立てる
- 注意: 船の中に水が見えるときは、形 `dry` で水面を切り抜く（`film/stillwater`）。船頭と竿は付いていない
- 近い物: 人が乗る小さな舟、屋形船、帆のある舟は `props/boat`。こちらは荷を山と積んだ、長い荷船

`works/<作品名>/` に置くファイル。船がゆっくりゆれる。このまま動く。水面は付いていない。

```json
{
	"format": "film",
	"needs": {
		"../../film/jointed": ["jointed"],
		"../../src/things/cargoboat": ["cargoboat"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{
					"let": {
						"boat": "=jointed(cargoboat({ load: 'cloth' }, 1), { along: 2 }).object"
					}
				},
				["scene.add", "=boat"],
				{
					"give": {
						"$fn": ["t"],
						"do": [
							{ "set": { "boat.rotation.z": "=0.02 * Math.sin(t * 1.3)" } }
						]
					}
				}
			]
		}
	]
}
```

- 米俵を積む: `load` を `"bales"` にする
- 空の船にする: `load` を `"nothing"` にする

<!-- 確かめた版 019568 -->
