# 木の裏板が付いた金縁の額

暗い茶色の木枠の内と外に、真鍮色の細い線が走る。正面は絵が大きく見え、裏は全面が横木目の板になる。

- 使える所: 作品（`works/`）の JSON だけ。台本の小道具名には未登録
- 別名: 額、額縁、木製額縁、絵の額、木枠、金縁、裏板付きの額、額装、壁掛けの額、絵画用フレーム、picture frame、wooden frame、backing board
- 向く: 美術館の展示壁に写真や絵を飾る場面。観客が版画を正面から見た後で、裏側の木目に視線を移す画
- 向かない: 版画の周りに広い余白を取る場面。マットの付いた[展示用の額縁](gallery/frame.md)を使う
- 置き方: 原点は枠の中央で正面は +z。絵の面は原点より1.9 cm 手前、裏板の背面は5 cm 奥に来る
- 寸法: 絵の幅と高さを指定する。外寸は幅と高さにそれぞれ11.5 cm を加えた大きさで、奥行きは6.9 cm
- 照明: 図版は照明がなくても見えるが、木枠や裏板の木目を見せるには光が要る
- 撮り方: 例の《犀》（幅約1.28 m、高さ1 m）なら、画面比16:9、縦画角44度で枠の中心から前後に1.85 m 離れると、表も裏も四隅まで収まる
- 近い物: [美術館の展示室](gallery/hall.md)では、例の位置で裏板と正面の壁に10 cm の隙間が残る。壁に付けるなら枠の中心を z = −0.10 m に置く

`works/<作品名>/` に置くファイル。[デューラー《犀》](../../works/gallery-stories/sources.md)の縦横比を保ち、裏板と一緒に飾る。準備時に画像の読み込みを待ってから撮り始める。

```json
{
	"format": "film",
	"needs": {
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
				["k.frame", "=panel", "=art(image)", "=w", "=h"]
			]
		}
	]
}
```

<!-- 確かめた版 79aba2 -->
