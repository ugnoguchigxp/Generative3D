# 薪の燃える石かまどに載せた両手鍋

灰色の石を二段積んだ炉に黒い鍋が載る。手前に薪が突き出し、炎が鍋の底を橙色に照らす。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 野外炊事、炊事場、石かまど、薪火、両手鍋、煮炊き、野営、キャンプ道具、山林、camp cooking、campfire
- 向く: 野外炊事の説明で、火が鍋底に届く位置と薪の差し口を一緒に見せる。
- 向かない: 火口だけを上から観察する場合は鍋を外した [`works/island-harvest/stone-fire`](stone-fire.md)。
- 置き方: 炉の中心が地面の原点。鍋の底を同じ中心の25.2 cm上に置く。焚き口は +z、取っ手は左右に出る。
- 撮り方: 正面から薪と鍋の隙間を見せ、斜め上から鍋の中と石の並びを映す。
- 注意: 備品は最初に一度だけ読み込む。撤収時は保存した解放用の関数を呼び、共用の形と材質も解放する。

| 使いたい場面 | 模型の説明と使用例 |
| --- | --- |
| 林の背景 | [広葉樹と岩](forest.md)・[林床と下草](ground.md)・[雑穀とササ、釣り場](field.md) |
| 休憩と宿泊 | [山小屋と机](camp.md)・[東屋と丸太](timber.md)・[ベッド](bedding.md)・[物干し](washcloth.md) |
| 備品の点検 | [ライト・はさみ・積み薪](library.md)・[水筒](supplies.md)・[水流](water.md)・[箱わな](wildlife.md) |
| 枝葉の観察 | [ヤマノイモ](botany.md)・[タラノキ](branch.md)・[ヨモギとシソ](edible.md)・[キノコ](mushroom.md) |
| 実と根の観察 | [栗のいが](burr.md)・[堅果と中身](nuts.md)・[シイの枝](exhibits.md)・[自然薯と土](crop.md) |
| 火と調理器具 | [石かまど](stone-fire.md)・[ガスコンロ](campfire.md)・[鍋と茶碗](kitchen.md)・[短い木の棒](mash.md) |
| 食材と保存食 | [切った芋](meal.md)・[クルミと菓子](provisions.md)・[缶詰](stores.md)・[干し肉と泡](winter.md) |

`works/<作品名>/` に置くファイル。共用のモデル一覧から石かまどと鍋を読み込み、炎を動かす。

```json
{
	"format": "film",
	"needs": { "../../works/island-harvest/models": ["* as gear"], "three": ["Group"] },
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "release": { "$await": "=gear.prepare()" }, "jobs": "=[]" } },
				["gear.stoneHearth", "=scene", "=jobs"],
				{ "let": { "top": "=new Group()" } },
				["top.position.set", 0, 0.252, 0],
				["scene.add", "=top"],
				["gear.pot", "=top", 0, 0],
				{ "set": { "scene.userData.releaseGear": "=release" } },
				{
					"give": {
						"$fn": ["t"],
						"do": [{ "for": "tick", "of": "=jobs", "do": [["tick", "={t}"]] }]
					}
				}
			]
		}
	]
}
```

<!-- 確かめた版 1a30bf -->
