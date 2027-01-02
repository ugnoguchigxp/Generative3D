# 丸底の試験管を並べる試験管立て

理科室や研究室の卓上で試験管を立てる、両端に持ち手の付いた台。上板には丸い穴が並び、その真下に黒いゴムの受けが一つずつある。標準は明るい木製で、6本立てられる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 試験管立て、試験管たて、試験管スタンド、試験管ラック、試験管台、しけんかんたて、検体ラック、チューブラック、実験器具、理科室の道具、test tube rack、test tube stand、tube holder
- 向く: 研究者が番号順に並べた試料から一本を選ぶ手元。二列の液量を見比べる画には、[液面の見える試験管](../../docs/glassware.md#試験管と試験管立て)を挿す
- 向かない: 底の広い試薬瓶を穴に挿す場面。平底の瓶は `film/glassware` の `bottle` を実験台に直接置く
- 置き方: 原点は台の下の中央。+z 側から見て手前の左端が `slot1`。右へ数え、次は奥の列の左端へ進む。台は空で、試験管は別に置く
- 寸法: `diameter` を管の胴の外径、`tubeHeight` を管の全長に合わせる。抜くときは丸底が上板を越えてから傾ける
- 撮り方: 正面からは手前の管が奥の管に重なる。空き穴と列の違いは斜め上から見せる

| 値 | 並び方 |
| --- | --- |
| `columns` | 横に1〜10本。番号の付いた管を一列に並べるときに使う |
| `rows` | 手前から奥へ1〜3列。横10本で3列なら30本分 |

`works/<作品名>/` に置くファイル。二列の試験管立ての手前左と、そのすぐ奥に色違いの栓の試験管を挿す。このまま動く。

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
				{ "let": { "rack": "=testtuberack({ columns: 3, rows: 2 })", "stand": "=built(rack)" } },
				["scene.add", "=stand"],
				{
					"for": "slot", "of": ["slot1", "slot4"],
					"do": [
						{ "let": { "cap": "=slot === 'slot1' ? 'terra-plastic' : 'blue-plastic'", "tube": "=built(testtube({ cap }))" } },
						["tube.position.fromArray", "=rack.spots[slot].at"],
						["stand.add", "=tube"]
					]
				}
			]
		}
	]
}
```

<!-- 確かめた版 995d09 -->
