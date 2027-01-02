# プレゼン用の図解パネル　フローチャート、ガントチャート、矢羽、三角形

白いスライドに、見出しと色分けした図形、文字、矢印が並ぶ。Mermaid 風のフロー図では、ひし形から先へ進む接続線と、前の箱への戻り矢印に別々の言葉が付く。工程表やピラミッド図も同じ一枚に並べられる。

- 使える所: 作品（`works/`）の JSON だけ。図の入力には JSON も使える。台本の小道具には未登録。[Canvas に描く方法と入力例](../../../docs/diagram.md)
- 別名: プレゼンテーション、解説図、流れ図、業務フロー、工程図、プロセス図、手順図、スケジュール表、矢羽根、シェブロン、階層図、逆三角形、三者関係図、flowchart、Gantt chart、chevron、triangle、pyramid、diagram
- 向く: 申請の審査で、承認と差し戻しの分岐を見せる。展示会の準備で、並行する作業の進捗と開幕日を示す。試作・検証・改善の順番を説明する
- 向かない: 量の違いを棒が伸びる動きで見せる場面。銀・金・王冠が押しのける水量の比較には `props/refillchart`
- 置き方: 下の例は幅3.2 m、高さ1.8 mの平面。中心は原点から上に1.35 m、正面は +z
- 撮り方: 文字を読むときは正面から全体を入れる。下の例は片面で、裏や真横からは図が見えない
- 注意: 日程や進捗は計算しない。ガントの棒は左から1列目を起点に、開始列と終了列の両方を含む
- 注意: Mermaid の原文は読まない。箱に名前を付け、線の始点と終点を組にして渡す
- 注意: 分岐名が収まらないと線だけが残る。線の文字を置けないという警告が出たら、分岐名を短くする

| 値 `kind` | 画面に出るもの |
| --- | --- |
| `flow` | 箱と矢印でつなぐ分岐、合流、戻り道 |
| `gantt` | 横軸の見出し、作業ごとの横棒、節目のひし形、指定した接続線 |
| `chevrons` | 上下左右に進む矢羽の列。横並びなら下、縦並びなら右に説明を添えられる |
| `triangle` | 一つの三角形、段を重ねたピラミッドや逆三角形、三頂点と中央に語を置く関係図 |
| `shape`・`text` | 四角、円、多角形、太い矢印などの単体と、説明や凡例に使う文字 |
| `row`・`column` | いくつかの図を横一列、または縦一列に並べた画面 |

申請書に不足があれば申請に戻すフロー図を、正面に向けて置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../film/counting/kit": ["drawn"],
		"../../src/parts/diagram": ["drawDiagram"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{
					"let": {
						"{ map }": {
							"$": [
								"drawn",
								1280,
								720,
								{
									"$fn": ["pen"],
									"do": [
										{
											"let": {
												"{ issues }": {
													"$": [
														"drawDiagram",
														"=pen",
														{
															"kind": "flow",
															"title": "申請から承認まで",
															"nodes": [
																{ "id": "apply", "label": "申請" },
																{ "id": "check", "label": "審査", "shape": "diamond" },
																{ "id": "accept", "label": "承認" }
															],
															"edges": [
																{ "from": "apply", "to": "check" },
																{ "from": "check", "to": "accept", "label": "完備" },
																{ "from": "check", "to": "apply", "label": "不足", "via": "bottom" }
															]
														}
													]
												}
											}
										},
										{ "note": "描けなかった所と、その理由" },
										{
											"if": "issues.length",
											"do": [
												{
													"fail": "=new Error(issues.map((it) => `${it.where} ${it.reason}`).join())"
												}
											]
										}
									]
								}
							]
						}
					}
				},
				{
					"let": {
						"panel": "=new T.Mesh(new T.PlaneGeometry(3.2, 1.8), new T.MeshBasicMaterial({ map, toneMapped: false }))"
					}
				},
				{ "set": { "panel.position.y": 1.35 } },
				["scene.add", "=panel"]
			]
		}
	]
}
```

<!-- 確かめた版 78ca59 -->
