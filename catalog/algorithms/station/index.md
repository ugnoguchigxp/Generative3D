# 鉄道の駅（ホーム、線路、駅舎、跨線橋を値で組む日本と西洋の駅）

線路とホームを持つ駅を1つ組む。値で、日本か西洋か、1900年頃から現代までの年代、無人駅から大きな駅までの規模、ホームの並びを選ぶ。屋根、駅舎、跨線橋、ベンチや灯りが年代に合わせて替わる。汚れや目地まで描く、写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 駅、鉄道駅、停車場、ステーション、駅の建物、駅のホームと線路、駅を作る、railway station、train station
- 向く: 作品で時代と国の違う駅を置き、全体を見せる画。無人駅と大きな駅を並べて比べる解説。跨線橋やホームの形を説明する画
- 向かない: 台本で人がホームに立つ場面は `stages/station-platform`、駅舎の中は `stages/station-hall`、駅前は `stages/station-front`
- 向かない: 車両は作らない。模型の車両は `props/train-model`、到着して扉を開ける電車は `props/commuter-train`
- 向かない: 階段、スロープ、エスカレーター、エレベーターだけを置くなら `algorithms/climbs/index`
- 置き方: x が線路の向き、+z が見る側で、y = 0 がレールの上面。一番手前のホームの縁が z = 0。例は0.5 m 持ち上げる
- 値: `land`、`built`（建った年代）、seen（見る年代）、`size`、`laid`。線路の数 `tracks` は1〜6、ホームの長さ `long` は20〜200 m
- 細かい値: 屋根 `roof`、出口 `exit`、渡り方 `crossing`、駅舎 `house`、階段 `stairs`、エスカレーター `escalators`、駅名 `name`
- 字: 駅名標や案内の字は `lines` に別に返る。例は字を描かないので、看板は無地
- 動き: エスカレーターの踏段とエレベーターの箱は `moves` に返り、秒を渡すと場所が決まる
- 表の見方: `size` と `laid` の見た目は、日本の現代の駅の姿。国と年代を変えると、屋根や駅舎の姿も替わる

| `size` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `halt` | 無人駅 | 停留所、小さな停車場、秘境駅、unstaffed halt | 駅舎が無く、短い屋根のあるホームと、線路を渡る板とスロープ |
| `small` | 小さな駅 | 田舎の駅、ローカル線の駅、小駅、small station | ホームの裏に小さな駅舎が1棟あり、短い屋根が付く |
| `town` | 町の駅 | 普通の駅、中くらいの駅、町なかの駅、town station | 線路をまたぐ通路と駅舎、ベンチや自動販売機がある駅 |
| `great` | 大きな駅 | ターミナル駅、主要駅、大駅舎、central station | 線路が4本に増え、広いホームを大きな駅舎か屋根が覆う |

| `laid` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `side` | 片側のホーム | 単式ホーム、片面ホーム、1面のホーム、side platform | 線路の片側にホームが1面 |
| `facing` | 向かい合うホーム | 相対式ホーム、対向ホーム、2面2線、facing platforms | 線路を挟んで、ホームが2面向き合う |
| `island` | 島のホーム | 島式ホーム、中央のホーム、island platform | 線路と線路の間にホームが1面 |
| `terminus` | 行き止まりの駅 | 終着駅、頭端式ホーム、始発駅、terminus | 線路が端で止まり、櫛の歯の形に並ぶホームがつながる |

| `land` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `japan` | 日本の駅 | 国鉄の駅、和風の駅、日本の鉄道、Japanese station | 切妻の屋根と木の柵、今の型は黄色の点字ブロックのある駅 |
| `west` | 西洋の駅 | ヨーロッパの駅、イギリスの駅、欧米の駅、British station | 煉瓦の駅舎と鉄の跨線橋など、イギリス風の駅 |

| `built` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `1900` | 1900年頃の駅 | 明治の駅、ヴィクトリア朝の駅、汽車の時代の駅、Victorian station | 日本は土のホームと木の屋根、西洋は煉瓦の駅舎と緑の鉄の跨線橋 |
| `1950` | 1950年頃の駅 | 昭和の駅、戦後の駅、昔の駅、1950s station | 日本は屋根付きの跨線橋と木の駅舎、西洋は塔のある灰色の駅舎 |
| `1980` | 1980年頃の駅 | 昭和末の駅、国鉄末期の駅、1980s station | 日本は線路の上の駅舎、西洋は赤い鉄の跨線橋 |
| `now` | 現代の駅 | 今の駅、橋上駅舎、バリアフリーの駅、modern station | ガラス張りの通路と駅舎に、エレベーターの塔が立つ |

`works/<作品名>/` に置くファイル。1900年頃の西洋の町の駅を組み、ガラスは透けて、動く所は秒ごとに置き直す。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/station": ["planned", "shaped"],
		"../../src/parts/grounds/shape": ["builtGeometry", "goingGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "made": { "$": ["shaped", { "$": ["planned", { "land": "west", "built": "1900", "size": "town", "long": 40 }, 7] }] } } },
				{ "let": { "whole": "=new T.Group()", "look": "=landmarkMaterial()" } },
				{ "let": { "glass": "=new T.MeshStandardMaterial({ color: '#a9c6cf', transparent: true, opacity: 0.3, roughness: 0.15, side: T.DoubleSide, depthWrite: false })" } },
				{ "let": { "goes": { "$": ["goingGeometry", "=made.moves", { "x": 0, "z": 0, "turn": 0, "up": 0 }] } } },
				["whole.add", "=new T.Mesh(builtGeometry([{ shape: made.shape, x: 0, y: 0, z: 0, turn: 0 }]), look)", "=new T.Mesh(builtGeometry([{ shape: made.panes, x: 0, y: 0, z: 0, turn: 0 }]), glass)", "=new T.Mesh(goes.geometry, look)"],
				{ "note": "レールの下の道床や地面の下に出る分を持ち上げる" },
				{ "set": { "whole.position.y": 0.5 } },
				["scene.add", "=whole"],
				{ "give": { "$fn": ["t"], "do": [["goes.go", "=t"]] } }
			]
		}
	]
}
```

- `"land": "west"` を `"land": "japan"` にすると、土のホームと木の屋根の日本の駅になる。
- `"size": "town"` を `"size": "halt"` にすると、駅舎の無い無人駅になる。
- `"size": "town"` を `"size": "great", "laid": "terminus"` にすると、大屋根の下で線路が行き止まる大きな駅になる。

<!-- 確かめた版 cdfcba -->
