# 古代ギリシャの町並み（アテネ・スパルタなど5つのポリス）

赤い瓦と土の屋根の石壁の家、敷石の道、列柱の広場、丘の上の神殿と半円の野外劇場がある、紀元前4世紀ごろを思わせる架空の町。値 `polis` で、道沿いの名所と植木が町ごとに替わる。石目や瓦まで描く写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 古代ギリシャ、ギリシャの町、ポリス、都市国家、アゴラ、ドーリス式の列柱、神殿の丘、野外劇場、古代の町並み、Ancient Greek town
- 向く: 哲学者や市民が、列柱の柱廊や敷石の通りで話し合う画。丘の神殿や劇場を引きで見せる画。町ごとの名所を見比べる画
- 向かない: 台本で人が話す町の広場は `stages/stone-town` か `stages/mud-village`
- 置き方: 町の北西の角が原点で、東が +x、南が +z。街区は東西64 mで、名所は `district` の番号1の街区に出る
- 町全体: `createGreekTown` の `group` を足すと、住宅街、広場、神殿の丘と劇場がそろう。名所だけを置くと道も海も付かない
- 人の立つ所: `createGreekStage` の `plan.marks` が、名所の前の2人分の足元
- 撮り方: 名所は道の上の目の高さから。町の全体は南の上空から見下ろすと、丘の神殿まで入る

| `polis` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `athens` | アテナイの町並み | アテネ、アテナイ、古代アテネ、ギリシャの都アテネ、弁論の石段、ソクラテスの町、Athens | ドーリス式の柱が長く続く赤壁の柱廊と、石段の前に青銅の像が立つ広場 |
| `sparta` | スパルタの町並み | スパルタ、古代スパルタ、ラケダイモン、戦士の町、訓練場、葡萄棚、Sparta | 丸い盾を立てた的と槍の棚が並ぶ訓練場、葡萄棚と水路、山に囲まれた緑の集落 |
| `corinth` | コリントスの町並み | コリントス、コリント、陶工の町、焼き物の町、窯場、壺づくり、Corinth | 赤れんがの丸い窯と壺の棚が道沿いに並び、日よけの下に荷造り場がある町 |
| `syracuse` | シラクサの港町 | シラクサ、シラクーザ、シチリアの古代の港、アルキメデスの町、ギリシャの港町、桟橋、Syracuse | 海に面した石の岸壁と木の桟橋に、赤や青の帆を張った船が浮かぶ港町 |
| `thebes` | テーバイの町並み | テーバイ、テーベ、古代テーベ、城壁の町、城門、見張り台、Thebes | 双塔の城門と胸壁のある城壁、石段で上る見張り台があり、糸杉が並ぶ町 |

`works/<作品名>/` に置くファイル。名所の建物だけを置く。

```json
{
	"format": "film",
	"needs": {
		"../../src/algorithms/greek-town": ["greekTown", "district"],
		"../../src/algorithms/greek-town/build": ["workshop"],
		"../../src/algorithms/greek-town/sites": ["landmarks"],
		"../../src/parts/greek-town/three": ["createGreekTown"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "town": { "$": ["greekTown", { "polis": "athens" }, 41] } } },
				{ "note": "番号1の街区に、そのポリスの名所が出る。町の本体は材料と GLB を読むためだけに作り、場面には足さない" },
				{ "let": { "block": { "$": ["district", "=town", 1, "landmark"] }, "yard": { "$": ["workshop"] }, "kit": { "$await": { "$": ["createGreekTown", "=town"] } } } },
				["landmarks", "=block", "=yard"],
				{ "let": { "part": { "$": ["kit.section", "=town", "=yard.result", "landmark"] } } },
				{ "note": "街区の道は少し高いので、道の高さを床にそろえる" },
				{ "set": { "part.position.y": "=-block.middle.y" } },
				["scene.add", "=part"]
			]
		}
	]
}
```

- `"polis": "sparta"` で、丸い盾の的が並ぶ訓練場になる。
- `"polis": "corinth"` で、赤れんがの丸い窯と壺の棚になる。
- `"polis": "thebes"` で、双塔の城門と城壁になる。

<!-- 確かめた版 e46a7a -->
