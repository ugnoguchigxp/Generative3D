# 丸底の試験管と押し込み式のキャップ

理科室や現代の研究室で使う、底が半球の細長いガラス管。口を囲む丸い縁と、縦に細い筋が並ぶキャップを寄りで見せられる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 試験管、しけんかん、ガラス管、検体容器、サンプルチューブ、試料管、栓付き試験管、密栓、ふた、蓋、実験器具、理化学器具、test tube、sample tube、cap
- 向く: 研究者が年輪ごとに木片を別々の管へ入れる場面。栓の色で試料を見分け、指でキャップを押し込んで試験管に蓋をする手元
- 向かない: 机に直接立てて置く小瓶には、`film/glassware` の平底の `vial` を使う
- 置き方: 原点は丸底のいちばん下。自立しないので、`things/testtuberack` の底受けの中心に合わせる。管の真上にキャップを抜く空間を残す
- 寸法: `high` はキャップ込みの全長。同じ全長で栓を付けるとガラスの口が2.8 mm低くなる。開閉を映す間は同じ管を使い、栓だけを上下する
- 中身: この管は空。目盛りや傾けても水平を保つ液面は、[映像用の試験管](../../docs/glassware.md#試験管と試験管立て)で描く

| 値 | 画面で見分ける所 |
| --- | --- |
| `rim` | `rolled` は口に丸い巻き縁、`plain` は胴と同じ太さの平口 |
| `cap` | 標準の `none` は開いた口。青、赤茶、緑、白の樹脂を選ぶと着脱できるキャップが付く |

`works/<作品名>/` に置くファイル。台に挿した試験管から青いキャップを引き上げ、押し戻す。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"../../film/counting/kit": ["built"],
		"../../src/things/testtube": ["testtube"],
		"../../src/things/testtuberack": ["testtuberack"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "diameter": 0.024, "high": 0.1, "rack": "=testtuberack({ columns: 1, diameter, tubeHeight: high })" } },
				{ "let": { "stand": "=built(rack)", "tube": "=built(testtube({ diameter, high, cap: 'blue-plastic' }))" } },
				["tube.position.fromArray", "=rack.spots.slot1.at"],
				["stand.add", "=tube"],
				["scene.add", "=stand"],
				{ "let": { "cap": "=tube.getObjectByName('cap')" } },
				{ "give": { "$fn": ["t"], "do": [
					{ "set": { "cap.position.y": "=0.0075 * (1 - Math.cos(Math.PI * t / 2))" } }
				] } }
			]
		}
	]
}
```

<!-- 確かめた版 f79d82 -->
