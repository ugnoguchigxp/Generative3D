# 江戸時代の日本家屋と寺・奉行所（武家屋敷、商家、農家、庄屋、茶室、お白洲、大広間など13種）

家や堂を1棟、室内の造りと建具ごと組む。値 `kind` で、足軽から大身までの侍の家、商家、農家、茶室、寺の本堂、町奉行所、広間を選ぶ。
幅は約4〜21 m。瓦や茅の屋根、障子、畳、板縁、土間まで作り込んだ撮影用の創作で、人が中に立てる大きさ。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 日本家屋、和風の家、昔の日本の家、江戸時代の家、古民家、屋敷、座敷、時代劇の建物、和風建築、Japanese house、Edo house
- 向く: 時代劇や昔の日本の話で、家や役所の造りを外から見せる画。身分や家業ごとの住まいを並べて比べる解説
- 向かない: 台本の農家の中は `stages/old-house`、和室の会話は `stages/room`、寺の縁側の会話は `stages/temple-veranda`
- 置き方: 表の通りが +z、奥の庭が −z。地面は y = 0 で、床は約0.44 m 上。大きさは m のまま置く
- 中と周り: `house` は建物と敷地の内、`panels` は動く建具。`grounds` は庭、塀、門、遠くの山と地面
- 小物: 反物、桶、提灯や灯籠、庭石は別の部品で、形には入らない（`site` が場所を持つ）。襖絵と掛け軸の絵も付かない
- 値: bay は柱間（1.7〜1.98 m）、`extra` は奥に足す間数（0〜2）、`rise` は床の高さ（0.36〜0.5 m）
- 撮り方: 正面の斜め上から引くと、屋根の形と土間、障子が入る。真上からは屋根しか見えない
- 同じ一棟: `bugyo` と `shirasu` は同じ奉行所の建物で、初めに開いている戸と見る視点が違う
- 近い物: 茶室の茶筅や茶杓を単独で手に持つ場面は `props/saho`。茶碗と茶入は `props/utsuwa`
- 近い物: 外側だけの町家は `algorithms/house/index` の `machiya`、日本の城の天守は `algorithms/landmark/index`

| `kind` | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `ashigaru` | 足軽の組屋敷 | 足軽の家、組屋敷、下級武士の家、侍の長屋、foot soldier's house | 瓦屋根の小さな平屋で、障子の横に土間の入口がある |
| `retainer` | 家臣の屋敷 | 武家屋敷、侍の家、武士の屋敷、藩士の家、samurai house | 瓦屋根の平屋で、障子の座敷と土間が並び、笹が植わる |
| `mansion` | 大身の屋敷 | 武家屋敷、大名屋敷、家老の屋敷、旗本屋敷、上級武士の屋敷、samurai mansion | 横に長い瓦屋根の屋敷で、障子と縁が長く続く |
| `shop` | 江戸の小店 | 商家、小商い、呉服屋、町の店、店先、Edo shop | 暖簾の下の店台に反物が並ぶ、瓦屋根の小さな店 |
| `wholesale` | 江戸の問屋 | 問屋、大店、商家、帳場、蔵のある店、Edo wholesaler | 二段の瓦屋根と長い暖簾の下に、帳場と店台がある商家 |
| `nagasaki` | 長崎の南蛮貿易商 | 貿易商の家、南蛮貿易、長崎の商家、荷揚げ場、Nagasaki trader's house | 板葺きの屋根の下に、白い糸の束と樽が並ぶ商家 |
| `farm` | 農家 | 百姓の家、茅葺きの家、田舎の家、囲炉裏の家、Japanese farmhouse | 厚い茅葺きの屋根に土間と障子、脇に俵を積んだ家 |
| `headman` | 讃岐の大庄屋 | 庄屋、名主、豪農の屋敷、長屋門、village headman | 大きな茅葺き屋根の裾に瓦をめぐらせた、横に長い屋敷 |
| `tea` | 利休好みの茶室 | 茶室、草庵、待庵、にじり口、茶の湯、tea house | 板屋根と土壁の小さな小屋で、軒先を2本の柱で支える |
| `temple` | 寺の本堂と境内 | お寺、寺院、本堂、仏堂、山門、Buddhist temple | 反った大きな瓦屋根と向拝、欄干の付いた縁がある堂 |
| `bugyo` | 江戸の町奉行所 | 奉行所、町奉行、町役所、与力と同心の詰所、magistrate's office | 瓦屋根の長い棟から一部が前へ張り出す、畳敷きの役所 |
| `shirasu` | 裁きの場・お白洲 | お白州、白洲、裁判の場、お裁き、時代劇の法廷、Edo court | 奉行所の棟の前に筵が敷かれ、縁と座敷から見下ろす |
| `hiroma` | 大名の広間 | 大広間、御殿、書院、謁見の間、大名屋敷の広間、daimyo audience hall | 瓦屋根の下に畳敷きの広い座敷と、欄干の板縁 |

`works/<作品名>/` に置くファイル。家臣の屋敷を建てる。`grounds`（庭と遠くの山）は置かない。

```json
{
	"format": "film",
	"needs": {
		"three": ["* as T"],
		"../../src/algorithms/japanese-house": ["japaneseHouse"],
		"../../src/parts/grounds/shape": ["builtGeometry"],
		"../../src/parts/landmarks/three": ["landmarkMaterial"]
	},
	"gives": ["placed"],
	"do": [
		{
			"def": "placed",
			"takes": ["scene"],
			"do": [
				{ "let": { "it": { "$": ["japaneseHouse", { "kind": "retainer" }, 7] } } },
				{ "let": { "paint": { "$": ["landmarkMaterial"] }, "whole": "=new T.Group()" } },
				{ "note": "house は建物と敷地の内、panels は開け閉めする建具。grounds（遠くの山と地面）は置かない" },
				{ "for": "part", "of": "=[it.house, ...it.panels.map((p) => p.mesh)].filter((s) => s.index.length)", "do": [["whole.add", "=new T.Mesh(builtGeometry([{ shape: part, x: 0, y: 0, z: 0, turn: 0 }]), paint)"]] },
				{ "note": "荷揚げ場のように地面より下がある家は、その分だけ持ち上げる" },
				{ "set": { "whole.position.y": "=Math.max(0, -new T.Box3().setFromObject(whole).min.y)" } },
				["scene.add", "=whole"]
			]
		}
	]
}
```

- `"kind": "retainer"` を `"kind": "farm"` や `"kind": "temple"` にすると、茅葺きの農家や寺の本堂になる。
- `[it.house,` を `[it.house, it.grounds,` にすると、庭や塀と遠くの山まで入る（引きでは建物が小さく写る）。

<!-- 確かめた版 764b14 -->
