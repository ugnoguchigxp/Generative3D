# 肩と両端がなだらかに下がる畑の畝

土を盛った細長い畝。横は丸い肩から溝に向かって低くなり、長手の両端も地面まで低くなる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 畝、うね、畝立て、畑、耕した土、土の列、土の盛り上がり、溝、耕作地、field ridges、furrow
- 向く: 乾いた畑の手前に寄り、畝の先が地面へ続くところを見せる。
- 向かない: 水位や作付けも指定する区画は [共用の田畑](field.md)。
- 置き方: furrowSurface に各畝の中心の X 座標、幅 wide と高さ high、Z 方向の全長 deep を渡す。畝の中央を Z=0、土面を Y=0 とする。寸法はメートル。
- 両端: 第4引数で −Z 側と +Z 側の下りの長さを別々に指定する。省略時はいずれも幅の0.68倍。どちらも全長の36%まで。
- 近い物: `film/farmland/terraces` は石積みや法面で区画全体を段に分ける。
- 撮り方: 斜め上から、畝の肩と長手の先を同時に入れる。

`works/<作品名>/` に置く例。土面の上に、両端の下りの長さが異なる三本の畝を置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["Mesh", "BoxGeometry"],
		"../../film/farmland/ridges": ["furrowSurface"],
		"../../film/farmland/surface": ["soil"]
	},
	"gives": ["placed"],
	"do": [{
		"def": "placed", "takes": ["scene"], "do": [
			{ "let": {
				"bed": "=new Mesh(new BoxGeometry(2.1,.2,3.5),soil('#765e45'))",
				"ridges": "=new Mesh(furrowSurface([-.62,0,.62],{wide:.47,high:.16},3,[.39,.65]),soil('#8a684b'))"
			} },
			["bed.position.set", 0, -0.1, 0],
			["scene.add", "=bed", "=ridges"]
		]
	}]
}
```

<!-- 確かめた版 30e682 -->
