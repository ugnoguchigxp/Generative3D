# ニューヨークの大橋（ブルックリン橋など、吊り橋4つとトラス橋1つ）

マンハッタンの広い川に架かる大きな橋を1つ組む。値 bridges で、石の塔の吊り橋、鋼の塔の吊り橋、鋼のトラス橋から選ぶ。
塔は水面から84〜184 m、例の置き方で長さ約1〜2 km あり、人よりずっと大きい。梁とケーブルを組んだ、平らな色の簡略な形。
同じ作り元で、建物と地面と5つの橋がそろったマンハッタン島の町全体も組める。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 大橋、吊り橋、ニューヨークの橋、マンハッタンの橋、大きな橋、長い橋、摩天楼の町の橋、suspension bridge、New York bridge
- 向く: ニューヨークを舞台にした話で、川に架かる大橋を遠くから見せる引きの画。大橋の種類を並べて、塔やケーブルの形を見比べる画
- 向かない: 庭や堀に架かる、人が歩いて渡る小さな橋は `algorithms/bridge/index`。台本で人が橋の上に立つ場面は `stages/stone-bridge`
- 置き方: `from` から `to` へ一直線に架かる。元の値は町の座標なので、1つだけ置くときは例のように替える。地面の高さは関数で渡す
- 水と岸: どちらも作らない。水面の板と両岸の地面を別に置く
- 値: `high` は水面から塔の先まで、`deck` は道の高さ、`wide` は道の幅（どれも m）。色は付かないので、部分ごとの番号 `stuff` で塗る
- 撮り方: 斜め横から少し見下ろして引くと、塔とケーブルの形が入る。端の真正面からは橋の長さが見えない

| bridges | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `brooklyn` | ブルックリン橋 | ブルックリンブリッジ、石の塔の吊り橋、Brooklyn Bridge | 二つの石の塔からケーブルで吊った橋 |
| `manhattan` | マンハッタン橋 | マンハッタンブリッジ、鋼の吊り橋、Manhattan Bridge | 二つの鋼の塔からケーブルで吊った橋 |
| `williamsburg` | ウィリアムズバーグ橋 | ウィリアムズバーグブリッジ、鋼の吊り橋、Williamsburg Bridge | 二つの鋼の塔からケーブルで吊った長い橋 |
| `queensboro` | クイーンズボロ橋 | クイーンズボロブリッジ、59丁目橋、トラス橋、Queensboro Bridge | 四つの塔の間を鋼のトラスでつないだ橋 |
| `washington` | ジョージ・ワシントン橋 | ジョージワシントンブリッジ、ハドソン川の橋、George Washington Bridge | 高い二つの鋼の塔で、広い川を一またぎにする吊り橋 |

`works/<作品名>/` に置くファイル。床（y = 0）を岸の地面にして、川の水面の上にブルックリン橋を架ける。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/manhattan": ["bridgeOf", "bridges"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "note": "塔から塔までと、両脇をその半分ほどだけ、x に沿って置く" },
				{ "let": { "own": "=bridges['brooklyn']" } },
				{ "let": { "first": "=own.towers[0]", "last": "=own.towers[own.towers.length - 1]", "side": "=Math.round((own.towers[1] - own.towers[0]) * 0.48)" } },
				{ "let": { "long": "=last - first + 2 * side" } },
				{ "let": { "it": { "$": ["bridgeOf", { "...": "=own", "from": [0, 0], "to": ["=long", 0], "towers": "=own.towers.map((s) => s - first + side)" }, "=() => 0"] } } },
				{ "note": "路面、鋼、石、ケーブルの順の色。番号は extra.stuff" },
				{ "let": { "paints": ["#5b5c5e", "#7d8d96", "#b09a7c", "#56606a"], "colours": "=new Float32Array(it.position.length)" } },
				{ "for": "i", "from": 0, "below": "=it.extra.stuff.data.length", "do": [{ "run": "=new T.Color(paints[it.extra.stuff.data[i]]).toArray(colours, i * 3)" }] },
				{ "let": { "shape": "=new T.BufferGeometry()" } },
				["shape.setAttribute", "position", "=new T.BufferAttribute(it.position, 3)"],
				["shape.setAttribute", "normal", "=new T.BufferAttribute(it.normal, 3)"],
				["shape.setAttribute", "color", "=new T.BufferAttribute(colours, 3)"],
				["shape.setIndex", "=new T.BufferAttribute(it.index, 1)"],
				{ "let": { "whole": "=new T.Mesh(shape, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }))" } },
				{ "set": { "whole.position.x": "=-long / 2" } },
				["scene.add", "=whole"],
				{ "let": { "river": "=new T.Mesh(new T.PlaneGeometry(last - first, 360).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#4f7f86', roughness: 0.35 }))" } },
				{ "set": { "river.position.y": 0.5 } },
				["scene.add", "=river"]
			]
		}
	]
}
```

- `'brooklyn'` を `'manhattan'` にすると鋼の塔の吊り橋、`'queensboro'` で四つの塔のトラス橋、`'washington'` で高い塔の吊り橋になる。

<!-- 確かめた版 ab8e94 -->
