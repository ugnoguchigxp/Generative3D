# ガントチャート、矢羽、ピラミッド図、フロー図の配置を作る道具

図の中身を渡すと、四角、丸、線、多角形、文字の位置と大きさと色が、メートルで返る。
これを板や立体にして、厚みのある工程表や段の図を作る。例は幅3.6 mの白い板に、工程の棒と段と矢羽が浮き出る。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: ガントチャート、工程表、矢羽根、シェブロン、三角形の図、フローチャート、流れ図、図解の配置、立体の図解、diagram layout
- 向く: 展示会の準備の工程表と、方針の段の図を、厚みのある形にして会場に立てる画
- 向かない: 文字まで描いた平らな図を1枚貼るだけなら `parts/diagram/index`。図の種類と呼び名の表もそちら
- 向かない: 数の大小を比べる棒グラフや円グラフ（その種類は無い）
- 置き方: 返る位置の原点は紙面の真ん中で、右が +x、上が +y。大きさは `wide` と `high`（省くと1.6×0.9 m）
- 使い方: `diagram` に `kind` と中身と種を渡す。返る `marks` を描く順に置く。文字は `parts/diagram` の描き手で描ける
- 注意: 日程や進捗は計算しない。文字の幅は概算で、入らない字や線は `issues` に出る

`works/<作品名>/` に置くファイル。左に工程の棒と節目のひし形、右に三段の三角形と三つの矢羽が、白い板から浮き出る。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../film/counting/kit": ["drawn"],
		"../../src/algorithms/diagram": ["diagram"],
		"../../src/parts/diagram": ["paintDiagram"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "plan": { "$": ["diagram", { "kind": "row", "wide": 3.6, "high": 1.8, "title": "展示会の準備", "items": [
					{ "kind": "gantt", "weight": 1.6, "columns": ["1週", "2週", "3週", "4週", "5週", "6週"], "rows": [
						{ "id": "plan", "label": "企画", "bar": [1, 2] },
						{ "id": "make", "label": "制作", "bar": [2, 4], "text": "50%" },
						{ "id": "setup", "label": "設営", "bar": [5, 5] },
						{ "id": "open", "label": "開幕", "mark": 6 }
					], "edges": [{ "from": "make", "to": "setup" }] },
					{ "kind": "column", "items": [
						{ "kind": "triangle", "layers": ["目的", "方針", "作業"] },
						{ "kind": "chevrons", "items": ["試作", "検証", "改善"] }
					] }
				] }, 0] }, "whole": "=new T.Group()", "words": [] } },
				["whole.add", "=new T.Mesh(new T.BoxGeometry(3.7, 1.9, 0.04).translate(0, 0, -0.021), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }))"],
				{ "note": "四角、丸、閉じた線は厚みのある形に、開いた線は細い角材にする。薄い下地と小さな印は厚みをほぼ付けない" },
				{ "for": "m", "of": "=plan.marks", "do": [
					{ "if": "m.kind === 'text'", "do": [["words.push", "=m"]], "else": [
						{ "let": { "paint": "=new T.MeshStandardMaterial({ color: m.fill ?? m.stroke, roughness: 0.6 })", "depth": "=['#edf3f4', '#f6f9fa'].includes(m.fill) || m.box?.w < 0.05 ? 0.006 : 0.07" } },
						{ "if": "m.kind === 'path' && !m.closed", "do": [
							{ "for": "i", "from": 1, "below": "=m.points.length", "do": [
								{ "let": { "[x, y]": "=m.points[i - 1]", "[u, v]": "=m.points[i]", "line": "=Math.max(0.008, m.line ?? 0)" } },
								{ "let": { "bar": "=new T.Mesh(new T.BoxGeometry(Math.hypot(u - x, v - y) + line, line, 0.02), paint)" } },
								["bar.position.set", "=(x + u) / 2", "=(y + v) / 2", 0.008],
								{ "set": { "bar.rotation.z": "=Math.atan2(v - y, u - x)" } },
								["whole.add", "=bar"]
							] }
						], "else": [
							{ "let": { "shape": "=m.kind === 'path' ? new T.Shape(m.points.map(([x, y]) => new T.Vector2(x, y))) : m.kind === 'ellipse' ? new T.Shape().absellipse(m.box.x, m.box.y, m.box.w / 2, m.box.h / 2, 0, Math.PI * 2) : new T.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new T.Vector2(m.box.x + a * m.box.w / 2, m.box.y + b * m.box.h / 2)))" } },
							["whole.add", "=new T.Mesh(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), paint)"]
						] }
					] }
				] },
				{ "note": "文字だけを透明な紙に描いて、浮き出た形の少し前に置く" },
				{ "let": { "{ map }": { "$": ["drawn", 2048, 1024, { "$fn": ["pen"], "do": [["paintDiagram", "=pen", "={ ...plan, marks: words }", { "background": "transparent" }]] }] } } },
				["whole.add", "=new T.Mesh(new T.PlaneGeometry(3.6, 1.8).translate(0, 0, 0.072), new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false }))"],
				{ "set": { "whole.position.y": 1.05 } },
				["scene.add", "=whole"]
			]
		}
	]
}
```

- 制作の `"bar": [2, 4]` を `[2, 3]` にすると、制作の棒が3週目で終わる。
- 三角形の指定に `"inverted": true` を足すと、下が尖った逆三角形になる。
- 矢羽の `items` に `"公開"` を足すと、4つの矢羽が並ぶ。

<!-- 確かめた版 78df57 -->
