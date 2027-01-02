# ヨーロッパの古い町並み（ロンドン・パリ・ウィーンなど6都市）

石畳の道の両側に、2〜6階ほどの家と明かりのともる店が続く、昔のヨーロッパの町。都市と年の組で、壁の色、屋根、窓、広場が替わる。歩いて見る写実寄りの絵柄で、町そのものは架空。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: ヨーロッパの町、欧州の町並み、西洋の古い町、石畳の町、近世の町、商店街、European old town
- 向く: 昔のヨーロッパの都市を歩く画。商店の並ぶ通りや、門をくぐって中庭へ入る画。同じ都市を2つの年代で見比べる画。中庭の外階段や通路を見せる画
- 向かない: 台本で人が話す石畳の町角は `stages/stone-town`、石の広場は `stages/stone-square`、今の商店街は `stages/shopping-street`
- 置き方: 会話背景の「散歩」には入れていない。作品では、都市と年の組と種を決め、道のりの区間ごとに家と道を作る。単位は m
- 選べる組: 値は `都市-年`。年は表の「見た目」にある物だけで、ほかの年は作れない
- 台本の舞台との選び分け: 人を立たせて話させるなら台本の舞台、都市と年代の違いを見せるならこの町

| 都市の値 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `london` | ロンドン | ロンドン、イギリス、英国の町、ジョージ王朝時代、18世紀のロンドン、連続住宅、London | 年は1735と1800。赤茶のれんがの連続住宅、上下窓、黒い鉄柵、敷石の歩道と木立。1800年は街灯と背もたれのあるベンチ |
| `paris` | パリ | パリ、パリス、フランス、ブルボン朝の時代、革命前のパリ、石造りの町、Paris | 年は1600と1750。クリーム色の石の家と青灰色の屋根、縞の日よけの露店、時計の塔。1750年は鎧戸と看板の文字 |
| `vienna` | ウィーン | ウィーン、ヴィーン、オーストリア、ハプスブルク、音楽の都、19世紀末のウィーン、Vienna、Wien | 年は1750と1890。淡い黄色の家、外階段のある中庭、緑の丸屋根の時計塔。屋根は橙から青灰に。1890年は音楽堂とカフェの席 |
| `budapest` | ブダペスト | ブダペスト、ブダペシュト、ハンガリー、ブダとペスト、東欧の町、Budapest | 年は1750と1800と1890。低い家に鎧戸と橙の屋根。1890年はれんがの高い集合住宅と緑の屋根、道に菱形の帯 |
| `madrid` | マドリッド | マドリッド、マドリード、スペイン、イスパニア、マヨール広場風、回廊のある広場、Madrid | 年は1750と1860。赤いれんがの建物が囲む土の大広場、アーチの回廊、木の軒。1860年は広場に植え込みと木 |
| `amsterdam` | アムステルダム | アムステルダム、アムステルダムの運河、オランダ、黄金時代、切妻の家、Amsterdam | 年は1630と1720。濃い赤れんがの切妻の家、運河と鉄の欄干の橋と荷舟、噴水。1720年は丸みのある破風が交じる |

`works/<作品名>/` に置くファイル。パリの通りの1区間の、片側の家並みと道を置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["Group", "Mesh"],
		"../../src/algorithms/european-town": ["europeanTown"],
		"../../src/algorithms/european-town/regions": ["datePlace"],
		"../../src/algorithms/european-town/build": ["buildings", "streetscape"],
		"../../src/algorithms/european-town/lots": ["lotsOf"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "town": { "$": ["europeanTown", { "$": ["datePlace", "paris-1750"] }, 41] } } },
				{ "let": { "site": "=town.range(0, 600).find((a) => a.district === 'row')" } },
				{ "let": { "houses": { "$": ["buildings", "=site", "=lotsOf(site).lots.filter((l) => l.z < 0)", true] }, "road": { "$": ["streetscape", "=site"] } } },
				{ "note": "形を1つの材料で描く。並木と店先の小物は付かない" },
				{ "let": { "part": "=new Group()", "material": { "$": ["landmarkMaterial"] } } },
				{ "for": "shape", "of": "=[houses.shape, road.shape]", "do": [["part.add", "=new Mesh(builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]), material)"]] },
				{ "note": "坂で床より下がる道を持ち上げる" },
				["part.position.set", 0, 0.5, 0],
				["scene.add", "=part"]
			]
		}
	]
}
```

- `"paris-1750"` を `"london-1800"` にすると、赤茶のれんがに上下窓と煙突の連続住宅になる。
- `"amsterdam-1720"` にすると赤れんがの切妻の家、`"vienna-1890"` にすると淡い黄色や桃色の家と青灰色の屋根になる。

<!-- 確かめた版 309fe3 -->
