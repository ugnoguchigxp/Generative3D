# パソコンの本体（デスクトップ PC、ゲーミング PC の箱）

画面の付かないパソコンの箱。例は黒い縦長のゲーム用で、前に光る輪のファンが三つ、左の側面はガラスで中の基板とカードが暗く見える。高さ47 cm。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: パソコン本体、PC、デスクトップ、タワーPC、ゲーミングPC、自作パソコン、ミニPC、古いパソコン、コンピューター、筐体、computer case、desktop PC、tower
- 向く: 光るゲーム用の本体を置いて見せる画
- 向かない: 画面とキーボードが一体の持ち運ぶ型は `props/laptop`
- 置き方: 原点は底の中央。前面が +z、ガラスの側面が -x。裏（-z）には差し込み口が並ぶ
- 値: `kind` で時代と形を選ぶ。`side`、`lights`、`power` で側面と光を変える
- 撮り方: front でファンが見える。中を見せるなら左（-x）から。右（+x）は黒い板だけ
- 近い物: 一緒に並べる画面は `props/monitor`、キーボードは `things/keyboard`

| 値 `kind` | 姿 |
| --- | --- |
| `desktop` | 横に寝たベージュの古い本体 |
| `tower` | 縦のベージュの古い本体 |
| `office` | 飾りの無い黒い事務用 |
| `mini` | 手のひらに乗る灰色の薄い箱 |
| `gaming` | 黒い大きな箱と三つのファン（初め） |
| `showcase` | 白い箱で、前と横がガラス |

`works/<作品名>/` に置くファイル。黒いゲーム用の本体を一台置く例。このまま動く。

```json
{
	"format": "film",
	"needs": {
		"../../film/counting/kit": ["built"],
		"../../src/things/computer": ["computer"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "it": { "$": ["built", { "$": ["computer", {}] }] } } },
				["scene.add", "=it"]
			]
		}
	]
}
```

<!-- 確かめた版 104c48 -->
