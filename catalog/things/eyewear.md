# 置いた眼鏡（丸みのある茶色い縁、サングラスにも）

丸みのある茶色の縁に透明なレンズをはめ、つるを後ろへ開いた眼鏡。幅約14 cm。値でレンズの形、縁、色が変わる。
面の平らな簡素な絵柄で、今の時代の眼鏡に見える。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 眼鏡、メガネ、丸眼鏡、老眼鏡、縁なし眼鏡、黒眼鏡、金縁、べっ甲、glasses、spectacles、eyeglasses、sunglasses
- 向く: 置いてある眼鏡を大きく映す画
- 向かない: JSON の台本で人が掛けたり外したりする場面は `props/glasses` か `props/sunglasses`
- 置き方: 原点は下端の高さの中央付近で、レンズの正面が +z。机の上の高さまで持ち上げる
- 値: `shape` はレンズの形、`rim` は縁（`rimless` はレンズがほとんど見えない）、`lens` はレンズの色、`frame` は縁の材料
- 値: `bridge` を `double` にすると、上に横の桟が1本増える
- 近い物: 手に持つ虫めがねは `props/handlens`

`works/<作品名>/` に置くファイル。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"../../film/counting/kit": ["built"],
		"../../src/things/eyewear": ["eyewear"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "it": { "$": ["built", { "$": ["eyewear", {}] }] } } },
				["scene.add", "=it"]
			]
		}
	]
}
```

<!-- 確かめた版 467b63 -->
