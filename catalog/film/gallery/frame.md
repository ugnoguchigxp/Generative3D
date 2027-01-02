# 金の縁取りとマットを選べる展示用の額縁

焦げ茶の木枠に金色の細い線が重なり、斜めから見ると縁の段差が光る。太い金縁と細い木枠のどちらにも、淡いクリーム色のマットを足せる。額の下に影が落ちる。

- 使える所: 作品（`works/`）の JSON だけ。台本の小道具名には未登録
- 別名: 額、額縁、絵の額、木の額、金縁、金の額縁、額装、マット付きの額、絵画用フレーム、picture frame、gilded frame、matted frame
- 向く: 美術館の壁に写真や絵を飾る場面。観客が版画の全図から細部へ寄る画。絵を斜めからのぞき、額の厚みまで見せる画
- 向かない: 額を裏返して裏板を調べる場面。片面の図版は裏から見ると中央が抜ける。裏板も映すなら[木の額](../workshop.md)（`film/workshop`）を使う
- 置き方: 原点は絵の中心で正面は +z。絵と枠を同じ親に置き、絵の面を親の z = 0 に合わせる。幅と高さは絵そのものの寸法で、縁は外へ広がる
- 壁との間: [展示室](hall.md)の正面なら絵を z = 0 に置く。影の面が絵の14.3 cm 後ろ、壁が15 cm 後ろに来る
- 照明: 展示室には灯りが付く。額だけを置いた暗い場面では、図版が見えても木枠とマットは黒くなる
- 撮り方: 例の《犀》は幅約1.28 m、高さ1 m。画面比16:9、縦画角44度で額の中央を正面から撮ると、距離1.85 m で額まで収まり、1.05 m では上下が切れる

| 値 `slim` | 値 `mat` | 枠と余白 | 絵の短辺が1 m のときの外寸の増分（幅・高さそれぞれ、影を除く） |
| --- | --- | --- | --- |
| `false` | `false` | 太い金縁 | 10.6 cm |
| `true` | `false` | 細い木枠 | 5.52 cm |
| `false` | `true` | 太い金縁とマット | 20.6 cm |
| `true` | `true` | 細い木枠とマット | 15.52 cm |

`works/<作品名>/` に置くファイル。[デューラー《犀》](../../../works/gallery-stories/sources.md)を額装する。準備時に画像の読み込みを待ってから撮り始める。最後の二つの値は順に `slim` と `mat`。

```json
{
	"format": "film",
	"needs": {
		"three": ["PlaneGeometry"],
		"../../film/gallery/frame": ["surround"],
		"../../film/gallery/hall": ["finishes"],
		"../../film/workshop": ["art", "group", "workshop"]
	},
	"gives": ["placed"],
	"do": [
		{
			"async": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "file": { "$asset": "../../works/gallery-stories/art/16.webp" }, "image": "=new Image()" } },
				{ "set": { "image.src": "=file.href" } },
				["await image.decode"],
				{ "let": { "k": "=workshop()", "panel": "=group(scene, 0, 1.86, 0)", "h": 1, "w": "=h * image.naturalWidth / image.naturalHeight" } },
				["k.mesh", "=panel", "=new PlaneGeometry(w, h)", "=art(image)", 0, 0, 0],
				["surround", "=k", "=finishes()", "=panel", "=w", "=h", true, true]
			]
		}
	]
}
```

- 太い金縁で絵を直接囲むには、末尾の二つを `false, false` に替える。

<!-- 確かめた版 8dcfcc -->
