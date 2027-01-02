# 「飲用」の札を付けた水筒と開いた飲み口

青灰色の胴に細い金属色の帯が回り、正面に白い札がある。黒いふたを外した姿では、ねじ山と飲み口の内側が見える。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 水筒、すいとう、携帯ボトル、魔法瓶、飲用水、飲み口、ねじ蓋、給水、容器、canteen、thermos
- 向く: 給水前に容器の札を読む場面。ふた付きの水筒と口の開いた水筒を並べる。
- 向かない: 落ちる水や跳ね返るしぶきを加えるなら [`works/island-harvest/water`](water.md)。
- 置き方: 底の中央が原点。札が +z。ふたを付けた高さは約22.5 cm。
- 撮り方: 札は正面から、飲み口の内側は上から見える。
- 注意: 開閉は二つの姿から選ぶ。ふたを回す途中の動きは含まない。

| ふたの状態 | 形と選び方 |
| --- | --- |
| 閉 | 黒いふた付き |
| 開 | ふたを外した口。ねじ山が見える |

`works/<作品名>/` に置くファイル。左はふた付き、右はふたを外した姿で置く。

```json
{
	"format": "film",
	"needs": {
		"../../works/island-harvest/library": ["prepare"],
		"../../works/island-harvest/supplies": ["canteen"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "release": { "$await": "=prepare()" } } },
				["canteen", "=scene", -0.067, 0],
				["canteen", "=scene", 0.067, 0, true],
				{ "set": { "scene.userData.releaseGear": "=release" } }
			]
		}
	]
}
```

<!-- 確かめた版 9b03cd -->
