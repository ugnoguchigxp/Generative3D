# 山の地形（尖峰・火山・カルデラ・台地など11種の山）

川が尾根と谷を削った山、火口のある円錐、環の形の崖、岩の塔、段の付いた台地などを、値で選んで一つ置く。大きさは一辺8192 m の正方形に立つ実寸。木も建物も無い、地形模型のような絵柄で、草・岩・雪の色は傾きと高さで塗り分ける。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 山、山岳、山の地形、高山、峰、山の形、地形模型、mountain、mountains、peak
- 向く: 旅の目的地の山を引きで見せる画。山の形や火山の種類を見比べて説明する図。空から山の全体を回って見せる画
- 向かない: 人が山道を歩いて話す場面は `stages/mountain-trail`。山のふもとの村は `stages/log-yard`
- 置き方: 原点は正方形の真ん中で、山の裾の高さは 0。床と重ならないように、例は4 m 沈める
- 大きさ: `metres` で一辺を変える。`peak`・bed・`ice`・`step`・`cap` はメートルなので、同じ割合で変える
- 高さ: `peak` は目安。できた高さは `height` か `heightAt` で読む
- 色: 返るのは高さだけ。例は急な斜面を岩、高さ1150 m から上のゆるい所を雪に塗る。例の火山は低く、雪はほぼ付かない
- 陰影: 頂点の法線を付け、左からの低い日の明暗も色に入れる
- 撮り方: 少し見下ろすと尾根の走り方と火口が見える。真上からは裾の広がりと谷筋が分かる
- 注意: 裾の高さ 0 の所は、床と色が違うと縁がぎざぎざに見える
- 近い物: 数百 m の丘・岩山・尾根は `algorithms/terrain/index`、礁に囲まれた山の島は `algorithms/archipelago/index`

| `mountainKinds` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `range` | 若い山脈 | 山脈、連山、尾根、mountain range | 鋭い尾根から、脇の尾根が何本も下る山なみ |
| `wall` | 屏風の山 | 稜線、長い尾根、山脈、ridge | 一枚の壁のように長く続く山 |
| `horn` | 尖った峰 | マッターホルン、ホルン、尖峰、horn peak | 低い尾根の上に、急な四角錐が一つ立つ山 |
| `arete` | 氷河の削った山 | アルプス、氷河、岩峰、ナイフリッジ、arete | 刃のような尾根と深い谷のある高い山 |
| `old` | なだらかな山 | 丘陵、里山、丸い山、rolling hills | 低く丸くなった古い山 |
| `volcano` | 火山 | 富士山、成層火山、火口、volcano | 頂上に火口のある円錐の山 |
| `gullied` | 雨に刻まれた火山 | ガリー、急な火山、eroded volcano | 雨の溝が深く刻まれた、急な火山 |
| `breached` | 崩れた火山 | セントヘレンズ、磐梯山、山体崩壊、breached crater | 片側が崩れ落ち、馬蹄形にえぐれた火山 |
| `caldera` | カルデラ | 阿蘇山、外輪山、陥没した火山、caldera | 広い環の崖の中に、新しい火口丘がある火山 |
| neck | 岩頸 | 岩の塔、デビルスタワー、火山の芯、volcanic neck | 火山の芯だけが塔や壁として残った岩山 |
| table | 卓状の台地 | テーブルマウンテン、メサ、グランドキャニオン、峡谷、table mountain | 頂の平らな台地を、崖と段が何重にも取り巻き、峡谷が切り込む地形 |

`works/<作品名>/` に置くファイル。火口のある火山を一つ置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/mountain": ["mountain", "mountainKinds", "heightAt"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "land": { "$": ["mountain", { "...": "=mountainKinds.volcano", "cells": 256 }, 41] } } },
				{ "note": "升の中心に頂点を置き、高さは heightAt で読む" },
				{ "let": { "wide": "=land.metres * (1 - 1 / land.cells)", "shape": "=new T.PlaneGeometry(wide, wide, land.cells - 1, land.cells - 1).rotateX(-Math.PI / 2)", "at": "=shape.getAttribute('position')" } },
				{ "for": "i", "from": 0, "below": "=at.count", "do": [["at.setY", "=i", "=heightAt(land, at.getX(i), at.getZ(i))"]] },
				{ "note": "法線が無いと、斜面の陰影が出ず、形が読めない" },
				["shape.computeVertexNormals"],
				{ "let": { "way": "=shape.getAttribute('normal')", "tint": "=new T.BufferAttribute(new Float32Array(3 * at.count), 3)", "green": "=new T.Color('#55703c')", "stone": "=new T.Color('#85776a')", "snow": "=new T.Color('#f2f5fa')" } },
				{ "note": "急な所は岩、1150 m より高くゆるい所は雪。低い日の明暗も色に入れ、どの明かりでも尾根と谷が読めるようにする" },
				{ "let": { "lamp": "=new T.Vector3(-0.8, 0.4, 0.45).normalize()" } },
				{ "for": "i", "from": 0, "below": "=at.count", "do": [
					{ "let": { "lit": "=0.4 + 1.1 * Math.max(0, way.getX(i) * lamp.x + way.getY(i) * lamp.y + way.getZ(i) * lamp.z)" } },
					{ "let": { "c": "=green.clone().lerp(stone, 1 - T.MathUtils.smoothstep(way.getY(i), 0.74, 0.92)).lerp(snow, T.MathUtils.smoothstep(at.getY(i), 1150, 1450) * T.MathUtils.smoothstep(way.getY(i), 0.55, 0.75)).multiplyScalar(lit)" } },
					["tint.setXYZ", "=i", "=c.r", "=c.g", "=c.b"]
				] },
				["shape.setAttribute", "color", "=tint"],
				{ "let": { "it": "=new T.Mesh(shape, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }))" } },
				{ "note": "裾の平らな所は床と重なるので、少し沈める" },
				{ "set": { "it.position.y": -4 } },
				["scene.add", "=it"]
			]
		}
	]
}
```

- `mountainKinds.volcano` を `mountainKinds.caldera` にすると、環の形の崖と中の火口丘になる。
- `mountainKinds.volcano` を `mountainKinds.horn` にすると、雪をかぶった尖った峰になる。
- `mountainKinds.volcano` を `mountainKinds.table` にすると、平らな頂を段の崖が取り巻く台地になる。

<!-- 確かめた版 500132 -->
