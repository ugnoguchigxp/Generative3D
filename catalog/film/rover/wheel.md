# キュリオシティのアルミ製の車輪（単体）

直径50 cm、幅40 cmの中空の金属の筒に、山形の突起と長方形の穴が並ぶ。横からのぞくと細いスポークが見える。へこみ、擦り傷、ひび割れ、破れ、折れた突起を重ねられ、裂けた縁がめくれて向こう側が透ける。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 火星探査車の車輪、アルミ車輪、金属タイヤ、ローバーのタイヤ、グローサー、リブ、亀裂、穴あき、損傷、摩耗、破損、Curiosity wheel、rover wheel、grouser、crack、wheel damage
- 向く: 技術者が車輪を回し、岩で開いた穴を点検する。試験台の車輪を横から撮り、薄い板の内側を見せる。
- 向かない: 六輪を連動させて岩を乗り越える場面には `film/rover/index`。
- 置き方: 原点は車軸の中心で、軸は x 方向。床から25 cm上げる。外周の角度はラジアンで、真上が0、+z 側へ増える。
- 撮り方: +z 側からは踏み面、+x 側からは車軸が見える。斜め上からは、破れの縁と筒の内側が一緒に入る。
- 注意: 整った四角い穴は初めからある目印。損傷の位置やめくれ方は写真を参考にした作例。
- 近い物: 写真の時期で選ぶなら `works/six-wheels/wheels`。砂に残る模様は `film/rover/tracks`。

`works/<作品名>/` に置くファイル。大きく破れた一輪を回し、裂け目を手前に向ける。

```json
{
	"format": "film",
	"needs": { "../../film/rover/wheel": ["roverWheel"], "../../works/six-wheels/wheels": ["big"] },
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "wheel": "=roverWheel(big)" } },
				{ "set": { "wheel.object.position.y": 0.25 } },
				["scene.add", "=wheel.object"],
				{
					"give": {
						"$fn": ["t"],
						"do": [
							{
								"set": { "wheel.object.rotation.x": "=Math.PI / 2 - big.tears[1].angle + 0.45 * (t - 1)" }
							}
						]
					}
				}
			]
		}
	]
}
```

<!-- 確かめた版 51dc7b -->
