# ローマの長盾で弓兵の斉射と騎兵の槍を受ける会戦

草原で、赤い長盾のローマ兵と青い丸盾のギリシャ兵が向かい合う。弓兵が弦を引き、斉射した矢が盾に突き立つ。馬上から槍を突く騎手、剣を振り下ろす歩兵、盾で相手を押し倒す兵を寄りで撮れる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 突進、振り抜き、斬り合い、横から斬る、二対一、助太刀、救援、相手を替える、隣へ加勢、戦列を突破、騎兵の追い打ち、背中を突く、被撃、膝から崩れる、転倒、踏み込み、踏ん張り、乱戦、合戦、古代戦争、戦場、野戦、戦列、盾の壁、盾兵、重装歩兵、軍団兵、弓矢、射角を上げる、斉射、矢を追う、騎馬突撃、白兵戦、追撃、shield wall、arrow volley、cavalry charge、battle
- 向く: 歩兵が長盾を上げて矢を防ぐ場面。敵を倒した兵が隣で囲まれた味方を助ける場面。騎兵が走り抜けながら槍で突く場面。戦列が崩れた相手を追う場面
- 向かない: 戦術を盤上の駒で説明する場面には `props/shieldturn`
- 置き方: 平野の地面は y = 0。作例は左のギリシャ兵を +x、右のローマ兵を −x に向ける。騎兵の通り道は盾を持つ兵から奥へ約1.2 m ずらす
- 撮り方: 横から見ると槍の先と盾が重なる瞬間が分かる。盾を正面から撮ると上げた盾で兵の顔が隠れる
- 近い物: 歩兵や騎兵が行進する遠景だけなら `props/ranks`
- 作例: [盾の列](../../../works/shield-line/main.json)には、配役と攻防、カメラの切り替えをまとめた。[台本の書き方](../../../docs/battle.md)

`works/<作品名>/` に置くファイル。長盾と矢だけを取り出し、左から飛んでくる矢を受ける。

```json
{
	"format": "film",
	"needs": {
		"three": [
			"* as T"
		],
		"../../film/battle/index": [
			"board",
			"missile",
			"arrowAt"
		]
	},
	"gives": [
		"placed"
	],
	"do": [
		{
			"def": "placed",
			"takes": [
				"scene"
			],
			"do": [
				{
					"let": {
						"shield": "=board('long')",
						"dart": "=missile()",
						"start": "=new T.Vector3(-1.3, 0.81, 1.4)",
						"end": "=new T.Vector3(0.17, 0.8, 0.11)",
						"axis": "=new T.Vector3(0, 0, 1)"
					}
				},
				[
					"shield.position.set",
					0,
					0.55,
					0
				],
				[
					"scene.add",
					"=shield",
					"=dart"
				],
				{
					"give": {
						"$fn": [
							"t"
						],
						"do": [
							{
								"let": {
									"shot": "=arrowAt(start, end, t, 0.52)"
								}
							},
							[
								"dart.position.copy",
								"=shot.point"
							],
							[
								"dart.quaternion.setFromUnitVectors",
								"=axis",
								"=shot.axis"
							]
						]
					}
				}
			]
		}
	]
}
```

<!-- 確かめた版 1764fb -->
