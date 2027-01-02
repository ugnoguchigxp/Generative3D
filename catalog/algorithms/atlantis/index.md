# アトランティス（プラトンの伝説に着想した、水の輪に囲まれた海の都）

青緑の水の輪と陸の輪が幾重にも中央の丘を囲み、丘の上に海の神の神殿が立つ都。外側に運河のある海の町と港があり、奥に緑の山が連なる。
白い石の建物に赤い石の壁、橙の金属の飾り。直径約740 m の大きな都で、近くの店や水路まで描く明るい絵柄。人の姿は無い。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: アトランティス大陸、海に沈んだ都、水没都市、伝説の島、失われた都、海の都、水の都、プラトンの理想都市、古代都市、Atlantis
- 向く: 失われた都の伝説を語る解説。海から港に入り、水の輪を渡って神殿の山を上る道のり。水路のある古代都市の街並み
- 向かない: ギリシャの神々の山の上の街は `algorithms/olympus/index`。人が出て話す台本。壊れた遺跡や廃墟の画
- 置き方: 単位は m。中央の島のまん中が原点で、海は +z、水面は y = 0。視点は `views` の場所の名で選ぶ
- 値: `sea` は海面の高さ（0〜12、12で海に沈んだ都）、`flow` は水の勢い（0〜1.5）、`stadion` は町の大きさ（16〜24）、`metal` は壁の金属張り（0〜1）、`green` は草木（0.5〜1.5）
- 時刻と天気: `stage.draw` の `time` は朝、昼、夕、夜。海や山、水の流れや木まで描くのは `atlantisStage`
- 描き方: 下の例は島の上の建物の形だけを昼の台に置き、丘の地面、水、木、神の像は付かない

| `views` の名前 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| whole | アトランティスの全景 | 伝説の都の全体、海に浮かぶ都、Atlantis overview | 山を背に、海の上に輪の町と周りの区画が並ぶ |
| `above` | 上からの鳥瞰 | 同心円の都市、輪の形の町、三重の水の輪、aerial view | 水の輪と陸の輪が同心に重なる町を上から見る |
| `gate` | 海の門 | 港の入口、二つの塔、sea gate | 二つの塔の間に、港と神殿の山が見える |
| `harbour` | 外港 | 港、三段櫂船、軍船、ガレー船、船渠、harbour | 帆柱の立つ櫂の船と、岸の下に口を開けた船渠 |
| `canal` | 海の町の運河 | 運河、太鼓橋、水の町、canal | 澄んだ運河に丸い橋が架かり、両岸に木と店 |
| `square` | 海の町の岸 | 荷揚げ場、波止場、港の岸、quay side | 手前に壺と木箱と石の柱、向こうに水面と山 |
| `street` | 水路の通り | 商店街、水の流れる大通り、古代の街並み、shopping street | 水路の両側に店が並び、上に三角の旗が下がる |
| `quay` | 運河の岸の店 | 壺の店、陶器の店先、pottery stall | 水辺の大きな木と、壺を並べた店先 |
| `bridge` | 水道橋と城壁 | 水道、赤い城壁、aqueduct | 道の両脇の赤い壁から水が落ち、奥に神殿の山 |
| `market` | 水の市場 | 市場、屋台、バザール、market | 縞の日よけの屋台に壺が並び、脇を水路が通る |
| `bath` | 浴場 | 公衆浴場、温泉、風呂、bath house | 尖ったアーチの建物の中に水を張った湯船 |
| `hill` | 神殿の山 | 中央の丘、段の滝、大階段、temple hill | 段ごとの滝にはさまれた大階段の上に神殿 |
| `springs` | 泉の庭 | 聖なる泉、噴水の庭、東屋、sacred spring | 丸い泉を柱の屋根が覆い、周りに糸杉が立つ |
| `temple` | ポセイドンの神殿 | 海神の神殿、ポセイドンの像、三叉槍、temple of Poseidon | 三叉槍を持つ像の神殿と、壁を流れ落ちる水 |
| `back` | 山の上から振り返る | 都を見下ろす眺め、見晴らし、view back | 大階段の上から、町並みと海を見下ろす |
| `moat` | 滝の下 | 城壁の滝、水の輪の水面、waterfall | 高い石壁から落ちる滝と、石のアーチ橋 |

`works/<作品名>/` に置くファイル。中央の丘の上の建物（神殿と泉の庭）だけを置く。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/atlantis": ["atlantis"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "city": { "$": ["atlantis", {}, 41] } } },
				{ "let": { "piece": "=city.pieces.find((p) => p.name === 'island')" } },
				{ "let": { "mesh": "=new T.Mesh(builtGeometry([{ shape: piece.made(2), x: 0, y: 0, z: 0, turn: 0 }]), landmarkMaterial())" } },
				["mesh.geometry.computeBoundingBox"],
				["mesh.position.set", 0, "=-mesh.geometry.boundingBox.min.y", 0],
				["scene.add", "=mesh"]
			]
		}
	]
}
```

- `p.name === 'island'` を `p.name === 'baths'` にすると、浴場の建物になる。
- `p.name === 'island'` を `p.name === 'trireme-0'` にすると、三段櫂船になる。

<!-- 確かめた版 72cc5f -->
