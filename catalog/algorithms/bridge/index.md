# 川や水路を渡る橋（石橋・鉄橋・太鼓橋・跳ね橋など9種）

水面をまたぐ短い橋を1つ組む。値 `style` で、石やれんがのアーチ、鉄橋、反った木橋、コンクリートの橋、床が跳ね上がる可動橋から選ぶ。どれも欄干と橋台が付き、人が歩いて渡れる反りと段になっている。石や板の目地まで描き込む、写実寄りの絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 橋、ブリッジ、川の橋、水路の橋、歩道橋、渡る橋、bridge、footbridge
- 向く: 川や堀、庭の池に橋を架け、人が渡る・橋の上で待ち合わせる画。舟を通すために橋が跳ね上がる場面。橋の種類を並べて見比べる画
- 向かない: 台本で人が橋の上に立つ場面は `stages/stone-bridge`、`stages/bascule-bridge`、`stages/dutch-canal`。広い川に架かる吊り橋は `algorithms/manhattan/index`
- 置き方: 原点は橋の真ん中で、岸の地面の高さが y = 0。橋は x の向きに渡り、+z が横顔。水面と川底は、値 water と bed の分だけ下
- 人の立つ所: `deckOf` に同じ `style`・`span`・`round` を渡すと、x ごとの足元の高さが分かる
- 水と岸: どちらも作らない。水面の板と両岸の地面を別に置く
- 値: `span` は岸から岸の長さ、`round` は反りで、0が平ら、1が歩いて越えられる一番丸い形。`rail` と `paint` は、省くと種類に合う欄干と色
- 動き: `bascule` と `dutch` は、`moves` の部品を回転軸 `at` で `most` まで回すと床が上がる。`hangs` の付く吊り材は、回さずに位置だけ動かす。ほかの橋は動かない
- 撮り方: 横から少し見下ろすと、アーチと欄干が一緒に入る

| `style` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `stone` | 石橋 | 石のアーチ橋、アーチ橋、眼鏡橋、stone bridge | 切石のアーチに石の道を載せた橋 |
| `brick` | れんがの橋 | 煉瓦橋、レンガ橋、れんがのアーチ橋、brick bridge | 赤いれんがのアーチの橋 |
| `iron` | 鉄橋 | 鋳鉄の橋、鉄の橋、iron bridge | 鉄のアーチが板の道を支え、格子の手すりが付いた橋 |
| `chinese` | 中国の太鼓橋 | 太鼓橋、中国風の橋、石の太鼓橋、moon bridge | 高く丸く反った石の橋 |
| `japanese` | 和風の木橋 | 反り橋、日本の橋、和風の橋、木の橋、日本庭園の橋、朱塗りの橋 | ゆるく反った木の桁に、柱と手すりが並ぶ赤い橋 |
| `plank` | 板橋 | 板の橋、木の橋、渡し板、plank bridge | 桁に板を渡し、丸太の手すりを付けた簡素な橋 |
| `modern` | 現代の橋 | コンクリート橋、コンクリートの橋、桁橋、concrete bridge | コンクリートの桁に縦格子の手すりが付いた橋 |
| `bascule` | 双葉の跳開橋 | 跳ね橋、可動橋、開閉橋、はね橋、跳開橋、bascule bridge | 鋼の床が真ん中で割れて、両岸へ跳ね上がる橋 |
| `dutch` | オランダの跳ね橋 | 跳ね橋、はね橋、木の跳ね橋、ゴッホの橋、drawbridge | 岸の門に載せた木の腕で、板の床を引き上げる橋 |

`works/<作品名>/` に置くファイル。床（y = 0）を川底にして水面の板を置き、オランダの跳ね橋を4秒かけて上げる。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/bridge": ["bridge"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "it": { "$": ["bridge", { "style": "dutch", "span": 5.6, "round": 0.7, "water": 1.15, "bed": 2.3 }, 7] }, "whole": "=new T.Group()", "look": "=landmarkMaterial()" } },
				{ "note": "x と y に回転軸の逆を渡すと、軸を中心に回る形になる" },
				{ "let": { "meshOf": "=(shape, x = 0, y = 0) => new T.Mesh(builtGeometry([{ shape, x: -x, y: -y, z: 0, turn: 0 }]), look)" } },
				["whole.add", "=meshOf(it.shape)"],
				{ "let": { "leaves": "=it.moves.map((m) => ({ ...m, mesh: m.hangs ? meshOf(m.shape) : meshOf(m.shape, m.at[0], m.at[1]) }))" } },
				{ "for": "leaf", "of": "=leaves", "do": [["whole.add", "=leaf.mesh"]] },
				{ "note": "川底まで bed（2.3 m）あるので、その分だけ持ち上げる" },
				{ "set": { "whole.position.y": 2.3 } },
				["scene.add", "=whole"],
				{ "let": { "sea": "=new T.Mesh(new T.PlaneGeometry(5.6, 9).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#4f7f86', transparent: true, opacity: 0.75 }))" } },
				{ "set": { "sea.position.y": 1.15 } },
				["scene.add", "=sea"],
				{ "give": { "$fn": ["t"], "do": [
					{ "for": "leaf", "of": "=leaves", "do": [
						{ "let": { "turn": "=leaf.most * T.MathUtils.smoothstep(t, 0, 4)", "[x, y]": "=leaf.at", "c": "=Math.cos(turn)", "s": "=Math.sin(turn)" } },
						{ "if": "leaf.hangs", "do": [["leaf.mesh.position.set", "=c * x - s * y - x", "=s * x + c * y - y", 0]], "else": [["leaf.mesh.position.set", "=x", "=y", 0], { "set": { "leaf.mesh.rotation.z": "=turn" } }] }
					] }
				] } }
			]
		}
	]
}
```

- `"style": "bascule"` で、真ん中から両岸へ開く鋼の跳ね橋になる。
- `"style": "japanese"` と `"round": 0.9` で、動かない赤い反り橋になる。
- `"style": "stone"` で、動かない石のアーチ橋になる。

<!-- 確かめた版 6f1163 -->
