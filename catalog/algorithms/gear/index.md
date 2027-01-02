# まっすぐな歯の列に歯車が載る、ラックとピニオン

平らな歯の棒の上に、丸い歯車が1つかみ合って載る。歯車が回ると、歯の棒が横へまっすぐ進む。台や軸受けの付かない部品だけの形で、角のはっきりした機械の絵柄。初めの大きさは歯車が直径約20 cm、歯の棒が長さ約1 mの、机の上の模型ほど。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 回転を直線の動きに変える仕組み、直線運動の機構、ギア、ギヤ、機械の部品、rack and pinion gear
- 向く: 回る動きが真っすぐな動きに変わる仕組みを大写しで見せる画。理科や技術の解説で、歯のかみ合いを見せる画
- 向かない: 台本で台に立つ歯車の組を見せる場面は `props/gears`（二つ、三つ、遊星、かさ、ウォーム）
- 置き方: 原点は歯車の軸の中心で、歯の列は x の向き。歯の面を見せる正面は +z。床に置くには、例の分だけ持ち上げる
- 値: `teeth` は歯車の歯数（8〜60）、`others` は歯の列の歯数（8〜80）、`module` は歯の大きさ、`wide` は厚み（module の何倍か）
- 動き: 歯車を z 軸で回し、歯の列は、1ラジアンごとに返る `slides` の分だけずらす
- ほかの組: 同じ関数 `gearing` で、二つ、三つの列、遊星歯車、かさ歯車、ウォームギアも組める。作品の JSON ではこの関数に組の名前を渡す

| `gearings` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `rack` | ラックとピニオン | ラック、ラックアンドピニオン、歯ざお、rack and pinion | まっすぐな歯の列に、歯車が載った組 |

`works/<作品名>/` に置くファイル。真鍮色の歯車を回し、灰色の歯の列を左右に行き来させる。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/gear": ["gearing"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "teeth": 18, "module": 0.01 } },
				{ "let": { "set": { "$": ["gearing", "rack", { "teeth": "=teeth", "others": 32, "module": "=module" }] }, "whole": "=new T.Group()" } },
				{ "note": "wheels の初めが歯車、次が歯の列。形は、かみ合う場所に置いてある" },
				{ "let": { "meshOf": { "$fn": ["shape", "color"], "give": "=new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(shape.position, 3)).setAttribute('normal', new T.Float32BufferAttribute(shape.normal, 3)).setIndex(Array.from(shape.index)), new T.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.45 }))" } } },
				{ "let": { "wheel": "=meshOf(set.wheels[0].shape, '#c39a55')", "row": "=meshOf(set.wheels[1].shape, '#8f969c')" } },
				["whole.add", "=wheel", "=row"],
				{ "note": "歯の列の下の面は、軸から ピッチ円の半径 + 歯の根と背の 3.45 module だけ下。床に付くまで持ち上げる" },
				{ "set": { "whole.position.y": "=teeth * module / 2 + 3.45 * module" } },
				["scene.add", "=whole"],
				{
					"give": {
						"$fn": ["t"],
						"do": [
							{ "let": { "angle": "=1.6 * Math.sin(1.5 * t)" } },
							{ "set": { "wheel.rotation.z": "=angle", "row.position.x": "=set.wheels[1].slides[0] * angle" } }
						]
					}
				}
			]
		}
	]
}
```

- `"teeth": 18` を `"teeth": 36` にすると、歯車が大きくなって輻（スポーク）の付いた形になる。

<!-- 確かめた版 0be425 -->
