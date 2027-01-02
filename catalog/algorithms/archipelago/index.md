# サンゴ礁に囲まれた南の島（双子島・環礁・ラグーンの島）

礁の輪を持つ熱帯の島を、海の深さから山の高さまで一そろい置く。島の形は、二つの山の島、低い砂の島の列、内海を囲む山の三つから選ぶ。差し渡し3 km ほどの実寸で、浅瀬と深みの色の違う地図のような絵柄。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 南の島、南国の島、熱帯の島、サンゴ礁、珊瑚礁、諸島、群島、南海の孤島、archipelago、tropical islands、coral reef
- 向く: 南の島の全体を空から見せて場所を伝える画。礁と礁湖の形を地図のように説明する図。航海の目的地を引きで見せる画
- 向かない: 台本で人が浜に立つ場面は `stages/twin-islands`、`stages/atoll`、`stages/lagoon-island`
- 置き方: 原点は真ん中で、海面の高さが 0。例は海の底が床より上になるよう14 m 持ち上げ、海面の板を置く
- 返る物: 一辺4096 m の高さの升目 bed。ほかに砕ける波の升目、水道 `passes`、平らな浜 `stages`
- ヤシ: `palms` は場所と大きさ、傾きの一覧だけ。例は木を立てない
- 色: 例は深さで海の底を、高さで砂浜と緑を塗り分ける
- 値: `{ ...twins, peak: 190 }` のように足して変える。双子島の `peak` は200 mで範囲を超える。環礁は `peak` と `gap` を持てない
- 撮り方: 真上からは礁の輪と島の形が分かる。横からは、島が薄い線に近くなる

| 値 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `twins` | 双子島 | 二つの島、海峡、twin islands | 海峡を挟んだ二つの山の島を、礁が囲む |
| atoll | 環礁 | リング状の島、モルディブ、アトール、atoll | 浅い礁湖を、低い砂の島の列が囲む |
| `lagoon` | ラグーンの島 | 礁湖、ボラボラ、タヒチ、lagoon island | 山が内海を囲み、水道が一つ外洋へ通じる島 |

`works/<作品名>/` に置くファイル。双子島と、そのまわりの礁を置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/archipelago": ["archipelago", "twins"],
		"../../src/algorithms/field": ["heightAt"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "bed": "=archipelago(twins, 7).bed" } },
				{ "note": "礁は原点から約1.5 km までなので、真ん中の3200 m を 8 m の升で敷く" },
				{ "let": { "shape": "=new T.PlaneGeometry(3200, 3200, 400, 400).rotateX(-Math.PI / 2)", "at": "=shape.getAttribute('position')" } },
				{ "for": "i", "from": 0, "below": "=at.count", "do": [["at.setY", "=i", "=heightAt(bed, at.getX(i), at.getZ(i))"]] },
				["shape.computeVertexNormals"],
				{ "let": { "way": "=shape.getAttribute('normal')", "tint": "=new T.BufferAttribute(new Float32Array(3 * at.count), 3)", "deep": "=new T.Color('#10385e')", "reef": "=new T.Color('#1f8591')", "shoal": "=new T.Color('#86d0bb')", "sand": "=new T.Color('#e6d6a6')", "green": "=new T.Color('#3d6e34')", "lamp": "=new T.Vector3(-0.8, 0.4, 0.45).normalize()" } },
				{ "note": "深い所から順に、礁湖、浅瀬、砂浜、緑と重ねる。陸は低い日の明暗も入れる" },
				{ "for": "i", "from": 0, "below": "=at.count", "do": [
					{ "let": { "h": "=at.getY(i)", "up": "=T.MathUtils.smoothstep" } },
					{ "let": { "c": "=deep.clone().lerp(reef, up(h, -9, -4)).lerp(shoal, up(h, -3, -0.8)).lerp(sand, up(h, -0.3, 0.6)).lerp(green, up(h, 3.4, 6))" } },
					{ "if": "h > 0.6", "do": [["c.multiplyScalar", "=0.4 + 1.1 * Math.max(0, way.getX(i) * lamp.x + way.getY(i) * lamp.y + way.getZ(i) * lamp.z)"]] },
					["tint.setXYZ", "=i", "=c.r", "=c.g", "=c.b"]
				] },
				["shape.setAttribute", "color", "=tint"],
				{ "let": { "land": "=new T.Mesh(shape, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }))", "sea": "=new T.Mesh(new T.PlaneGeometry(3200, 3200).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#2b86a0', transparent: true, opacity: 0.25 }))" } },
				{ "note": "海の底は -12 m。床（y = 0）より上に出す" },
				{ "set": { "land.position.y": 14, "sea.position.y": 14 } },
				["scene.add", "=land", "=sea"]
			]
		}
	]
}
```

- `twins` を2か所とも `lagoon` にすると、内海を囲む輪の形の山の島になる。
- `twins` を2か所とも atoll にすると、低い砂の島が礁湖を囲む環礁になる。

<!-- 確かめた版 69808a -->
