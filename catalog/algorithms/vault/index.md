# 石の丸天井とアーチ（筒形・交差・リブ付きの3種の天井）

柱で区切った1区画分の丸天井と、区画の境に渡すアーチを組む。かまぼこ形、4枚の曲面が対角で交わる形、対角に石の筋（リブ）と中央の丸い要石が付く形があり、アーチは半円にも尖った形にもなる。中世の聖堂や修道院、地下室の天井に合う。例は面のなめらかな明るい石の絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 丸天井、石の天井、アーチ、アーチ天井、ヴォールト、穹窿、尖頭アーチ、ゴシック建築の天井、vault、arch、ribbed vault
- 向く: 聖堂や修道院、地下室の天井を下から見上げる画。区画を並べて回廊や広間を作る画。天井の組み方の違いを並べて見比べる解説
- 向かない: 大聖堂1棟の外観は `algorithms/landmark/index`。天井を支える柱だけなら `props/pillar`
- 置き方: 区画の中心が原点で、アーチの立ち上がりが y = 0。柱の上の高さまで持ち上げて置く
- 見える向き: 面は下を向く片面で、裏は開く。上からも形を見せるときは両面で描く。下の面は日が当たらないので灯りを足す
- 値: `size` は x と z の長さ、`rise` は中央までの高さ。渡る長さの半分で半円、高いと尖り、低いと平たい
- アーチ: `arch` は x に渡る。z の向きに渡すときは y 軸で4分の1回す。`span`、`rise`、`wide`、`deep` を渡す
- つなぎ方: 隣の区画は、境の辺の長さ、アーチの高さ、`steps` が同じなら隙間なくつながる
- 色: 形だけが返る。石の継ぎ目は `uv`（m）を使って描く側で付ける。`extra.part` が面、リブ、アーチ、要石を分ける
- 無い物: 壁、床、柱は作らないので別に置く

| `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| barrel | 筒形の天井 | かまぼこ天井、トンネル天井、円筒ヴォールト、半円筒の天井、barrel vault | 1方向のアーチが奥へ続く、かまぼこ形の天井 |
| `groin` | 交差する天井 | 交差ヴォールト、十字天井、groin vault | 4枚の曲面が対角の稜線で交わる天井。稜線に石は付かない |
| `ribbed` | リブ付きの天井 | リブ・ヴォールト、筋交いの丸天井、ゴシックの天井、rib vault | 対角に石の筋が走り、中央に丸い石がある天井 |

| `moulding` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `plain` | 角の帯 | 四角いアーチ、角アーチ、plain arch | 断面が四角い帯のアーチやリブ |
| `roll` | 丸い繰形 | 丸棒の飾り、繰形、roll moulding | 丸い棒の両脇がえぐれた形のアーチやリブ |

`works/<作品名>/` に置くファイル。左から筒形、交差、リブ付きの区画を、高さ3 m の柱の上に並べる。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/vault": ["arch", "vault"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "stone",
			"takes": ["scene", "shape", "x", "turn", "z"],
			"do": [
				{ "note": "extra.part が 0 は天井の面、ほかはリブやアーチなので濃くする" },
				{ "let": { "geometry": "=new T.BufferGeometry()", "colour": "=new Float32Array(shape.position.length)" } },
				{ "for": "i", "of": "=[...shape.extra.part.data.keys()]", "do": [["colour.set", "=shape.extra.part.data[i] ? [0.36, 0.27, 0.18] : [0.66, 0.58, 0.44]", "=i * 3"]] },
				["geometry.setAttribute", "position", "=new T.BufferAttribute(shape.position, 3)"],
				["geometry.setAttribute", "normal", "=new T.BufferAttribute(shape.normal, 3)"],
				["geometry.setAttribute", "color", "=new T.BufferAttribute(colour, 3)"],
				["geometry.setIndex", "=new T.BufferAttribute(shape.index, 1)"],
				{ "let": { "mesh": "=new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide }))" } },
				{ "set": { "mesh.rotation.y": "=turn" } },
				["mesh.position.set", "=x", 3, "=z"],
				["scene.add", "=mesh"]
			]
		},
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "post": "=new T.MeshStandardMaterial({ color: '#b3a58b', roughness: 0.9 })", "bays": "=[{ kind: 'barrel', x: -6, rise: 2 }, { kind: 'groin', x: 0, rise: 2.2 }, { kind: 'ribbed', x: 6, rise: 3 }]" } },
				{
					"for": "bay",
					"of": "=bays",
					"do": [
						["stone", "=scene", { "$": ["vault", { "kind": "=bay.kind", "size": [4, 4], "rise": "=bay.rise" }, 1] }, "=bay.x", 0, 0],
						{ "let": { "edge": "=arch({ span: 4, rise: bay.kind === 'ribbed' ? 3 : bay.rise, wide: 0.36, deep: 0.2, moulding: 'roll' })" } },
						["stone", "=scene", "=edge", "=bay.x", 0, -2],
						["stone", "=scene", "=edge", "=bay.x", 0, 2],
						{ "if": "bay.kind !== 'barrel'", "do": [
							["stone", "=scene", "=edge", "=bay.x - 2", "=Math.PI / 2", 0],
							["stone", "=scene", "=edge", "=bay.x + 2", "=Math.PI / 2", 0]
						] },
						{ "for": "corner", "of": [[-2, -2], [2, -2], [-2, 2], [2, 2]], "do": [
							{ "let": { "column": "=new T.Mesh(new T.CylinderGeometry(0.17, 0.2, 3, 14).translate(bay.x + corner[0], 1.5, corner[1]), post)" } },
							["scene.add", "=column"]
						] },
						{ "note": "天井の下の面は日が当たらないので、区画ごとに灯りを置く" },
						{ "let": { "lamp": "=new T.PointLight('#ffe2b8', 9, 7)" } },
						["lamp.position.set", "=bay.x", 3.2, 0],
						["scene.add", "=lamp"]
					]
				}
			]
		}
	]
}
```

- 3区画の `kind` を `ribbed`、`x` を -4・0・4、`rise` を 3 にすると、すき間なく続くリブ天井の回廊になる。

<!-- 確かめた版 f78b4d -->
