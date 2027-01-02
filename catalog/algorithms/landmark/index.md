# 名所の建物（姫路城などの日本の天守、石の城、教会、大聖堂、神殿、ホワイトハウス、ペンタゴン）

建物1つの外側を組む。日本の天守と櫓、西洋の石の城、村の教会、大聖堂、ギリシャ・ローマ・エジプトの神殿などから名前で選ぶ。
高さは16〜65 m ほどで、ペンタゴンは幅約455 m。石垣、瓦、柱、窓まで描き込む、写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 名所、建物、ランドマーク、有名な建物、歴史的な建物、建築、観光名所、世界の建物、landmark、monument
- 向く: 歴史の話で、城や神殿、大聖堂の外観を引きで見せる画。旅の話で名所を一つずつ紹介する画
- 向かない: 城門の前で人が話す台本は `stages/japanese-castle`。地形に建つ西洋の城は `algorithms/castle/index`。建物の中の場面は `stages/room`
- 置き方: 原点は足元のまん中で、地面が y = 0、正面が +z。大きさは m のまま置く
- 中と周り: 外側だけで、中の部屋、地面、木や道は無い
- 値: 日本の城の8型は、名前を japanese-castle にして値 style で選ぶ（表の `edo` から `late-edo`）。ほかの行は値をそのまま名前にする
- 撮り方: 正面の斜め前から少し見下ろして引くと、屋根と石垣や柱が見える
- 史実: 実物を手がかりにした模型で、寸法は実物と違う。`hirajiro`、`late-edo`、`gifu` の姿は創作
- 近い物: 台本に置ける小さな神殿の模型は `props/delphisteps`

| 名前か `style` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `tenshu` | 天守 | 天守閣、日本の城、城、お城、Japanese castle keep | 反った石垣に、破風のある屋根を重ねた塔 |
| `edo` | 江戸城の天守 | 江戸城、天守閣、日本の城、城、Edo Castle | 大きな石垣の上の、黒い壁と緑の屋根の五重の天守 |
| `himeji` | 姫路城の天守群 | 姫路城、白鷺城、天守閣、日本の城、城、Himeji Castle | 白い大天守を小さな天守が囲む城 |
| `osaka` | 大阪城の天守 | 大阪城、大坂城、天守閣、日本の城、城、Osaka Castle | 高い石垣の上の、緑の屋根と金の飾りの大きな天守 |
| `azuchi` | 安土城の天主 | 安土城、信長の城、天主、日本の城、城、Azuchi Castle | 上に赤と金の八角の層を載せた天主 |
| `kumamoto` | 熊本城の天守 | 熊本城、天守閣、日本の城、城、Kumamoto Castle | 反りの強い石垣の上の、黒い大小の天守 |
| `gifu` | 岐阜城の天守 | 岐阜城、金華山の城、天守閣、日本の城、城、Gifu Castle | 二段の石垣の上の、最上階が朱塗りの小ぶりな三重の天守 |
| `hirajiro` | 五重天守の平城 | 平城、天守閣、日本の城、城、flatland castle | 入口の小屋が付いた、創作の五重の白い天守 |
| `late-edo` | 江戸後期風の三重櫓 | 櫓、三重櫓、天守台、日本の城、城、yagura turret | 空の天守台の隅に建つ、創作の三重の櫓 |
| `castle` | 石の城 | 西洋の城、城、城壁、城門、城塞、stone castle | 城壁と塔、落とし格子の門、天守がそろった城 |
| `village-church` | 村の教会 | 教会、石の教会、チャペル、village church | 正面に鐘の塔が立つ石の教会 |
| `boarded-church` | 板張りの教会 | 教会、木の教会、白い教会、チャペル、wooden church | とがった塔のある、白い板張りの教会 |
| `cathedral` | 大聖堂 | 教会、カテドラル、ゴシック建築、ノートルダム、cathedral | 二つの塔とばら窓、飛び梁のある石の聖堂 |
| `greek-temple` | ギリシャ神殿 | 神殿、パルテノン、パルテノン神殿、古代ギリシャ、Parthenon | 四方を柱で囲み、三角の破風を載せた神殿 |
| `roman-temple` | ローマ神殿 | 神殿、古代ローマ、Roman temple | 高い基壇に載り、正面に階段と柱廊がある神殿 |
| `egyptian-temple` | エジプト神殿 | 神殿、塔門、オベリスク、古代エジプト、ルクソール、Egyptian temple | 大きな塔門の前に、オベリスクと旗竿が立つ神殿 |
| `white-house` | ホワイトハウス | 大統領官邸、ワシントン、White House | 三角の破風と、半円形の柱廊のある白い館 |
| `pentagon` | ペンタゴン | 国防総省、五角形の建物、ワシントン、Pentagon | 五角形の棟を五重に重ね、真ん中を中庭にした建物 |

`works/<作品名>/` に置くファイル。原点に姫路城の天守群を建てる。

```json
{
	"format": "film",
	"needs": {
		"../../src/parts/landmarks/three": ["landmarkMaterial", "sceneLandmark"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "note": "材料は1つを全部の建物で共有する。最後の2つは種と、細かさ（2が近く用）" },
				{ "let": { "stone": { "$": ["landmarkMaterial"] } } },
				{ "let": { "it": { "$": ["sceneLandmark", "japanese-castle", "=stone", { "style": "himeji" }, 7, 2] } } },
				["scene.add", "=it.mesh"]
			]
		}
	]
}
```

- `"style": "himeji"` を `"style": "osaka"` や `"style": "kumamoto"` にすると、その天守になる。
- `"japanese-castle"` を `"cathedral"`、`{ "style": "himeji" }` を `{}` にすると大聖堂になる。名前はほかの表の名前にも替えられる。

<!-- 確かめた版 c7c892 -->
