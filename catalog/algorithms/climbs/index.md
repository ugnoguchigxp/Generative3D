# 駅の階段・スロープ・エスカレーター・エレベーター（昇り降りする物4種）

上の階へ上がる設備を1つずつ組む。踊り場のある階段、車椅子の通れるゆるい坂、動く段のエスカレーター、ガラスの塔の中を箱が上下するエレベーターがある。手すりや鋼の骨組みの付いた、今の駅にあるような形で、写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 昇降設備、昇降装置、駅の設備、上り下りする設備、上の階への道、バリアフリー設備、vertical transportation
- 向く: 駅の乗り換えや改札への上り口を見せる画。階段とエスカレーターが並ぶ所を引きで見せる画。エレベーターの箱が塔の中を上がる画
- 向かない: 台本で駅のホームの奥に階段やエスカレーターを見せるなら `stages/station-platform`（値 `escalators`）
- 向かない: 台本で人が玄関前の石段を上る場面は `stages/front-steps`、落ちるエレベーターの箱の中は `props/liftwall`
- 置き方: 原点は上り口の床の真ん中。正面は +z で、-z の向きへ上る。上る高さは値 `rise`（m）
- 階段の値: `wide` は幅、`of` は木・石・コンクリート・鋼、値 guard は手すりの下の作り。4 m より広いと中央にも手すりが付く
- 坂の値: `rise` は 4 m まで。勾配は12分の1までで、75 cm 上るごとに平らな所ができる。値 guard も選べる
- 動き: エスカレーターは `runs` で上り・下り・停止、`speed` は毎秒0.3〜0.75 m。`side` は側板がガラスか鋼
- 動き: エレベーターは下の階で扉を開けて待ち、上がって、また開ける。動く部分は `moves` の `at` に秒を渡した所に置く
- 人の立つ所: 階段、坂、エスカレーターは `stands` に x と z を渡すと足元の高さが分かる

| 関数 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `stairs` | 階段 | 段々、駅の階段、踊り場のある階段、stairs、staircase | 踊り場と手すりのある階段 |
| `ramp` | スロープ | 坂道、車椅子の坂、バリアフリー、通路の坂、ramp | 手すりの付いた、ゆるい坂の通路 |
| `escalator` | エスカレーター | 動く階段、escalator | ガラスの側板と黒い手すりの間を、段が動く階段 |
| lift | エレベーター | 昇降機、昇降機の塔、リフト、elevator、lift | ガラス張りの鋼の塔の中を、箱が上下する昇降機 |

`works/<作品名>/` に置くファイル。左からエレベーター、エスカレーター、階段、スロープを並べ、動く所は秒ごとに置き直す。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/climbs": ["stairs", "ramp", "escalator", "lift"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "whole": "=new T.Group()", "moving": [], "solid": "=landmarkMaterial()", "clear": "=new T.MeshStandardMaterial({ color: '#a9c6cf', transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide })" } },
				{ "let": { "meshOf": { "$fn": ["shape", "material"], "give": "=new T.Mesh(builtGeometry([{ shape, x: 0, y: 0, z: 0, turn: 0 }]), material)" } } },
				{ "note": "どれも上り口が z = 0、-z の向きへ上る。動かない形、透ける板、動く部分の順に置く" },
				{ "def": "put", "takes": ["climb", "x"], "do": [
					{ "let": { "one": "=new T.Group()" } },
					["one.add", "=meshOf(climb.shape, solid)"],
					{ "if": "climb.panes.index.length", "do": [["one.add", "=meshOf(climb.panes, clear)"]] },
					{ "for": "part", "of": "=climb.moves", "do": [
						{ "let": { "mesh": "=meshOf(part.shape, solid)" } },
						["one.add", "=mesh"],
						["moving.push", { "mesh": "=mesh", "part": "=part" }]
					] },
					{ "set": { "one.position.x": "=x" } },
					["whole.add", "=one"]
				] },
				["put", { "$": ["lift", { "rise": 3.6 }, 2] }, -5],
				["put", { "$": ["escalator", { "rise": 3.6, "runs": "up", "side": "glass" }, 7] }, -1.8],
				["put", { "$": ["stairs", { "rise": 3.6, "of": "concrete", "guard": "panel" }, 7] }, 1.4],
				["put", { "$": ["ramp", { "rise": 1.2, "guard": "rails" }, 7] }, 4.6],
				{ "note": "長さがそろわないので、まん中が原点の近くに来るまで手前へ寄せる" },
				{ "set": { "whole.position.z": 6 } },
				["scene.add", "=whole"],
				{ "def": "step", "takes": ["t"], "do": [
					{ "for": "it", "of": "=moving", "do": [["it.mesh.position.set", "=...it.part.at(t)"]] }
				] },
				["step", 0],
				{ "give": "=step" }
			]
		}
	]
}
```

- 階段を `"of": "wood"` と `"guard": "iron"` にすると、鉄の格子が付いた木の段の階段になる。
- エスカレーターの `"side": "steel"` で、側板が鋼になる。
- 坂の `"guard": "glass"` で、ガラスの板の手すりになる。

<!-- 確かめた版 683fde -->
