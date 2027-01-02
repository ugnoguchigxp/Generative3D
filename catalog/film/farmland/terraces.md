# 法面に沿って田が並ぶ棚田

石積みや土の斜面に支えられて、棚田の畦が低い段から高い段へ重なる。曲がる段では畦と稲の列も同じ向きに曲がり、各段の水面には高低差が見える。落とし板を上げると、水が法面の水路を下って次の田に入る。水門のない越流口では、敷居を越えた水が下の田へ流れる。

- 使える所: 作品（`works/`）の JSON だけ
- 別名: 棚田、段々田、段畑、千枚田、梯田、石積みの棚田、山間の水田、曲がった畦、段間の水路、取水量、越流口、terraced paddy、rice terraces
- 向く: 斜面の下から田の段差を見上げる。水門の開度を変えて、上の段から下の段へ送る水の量を比べる。
- 向かない: 一枚の田に脇の用水路から給水するカットには `film/farmland/irrigation` を置く。
- 置き方: `terracePlan` の `steps` に谷側から山側の順で段を並べる。原点は最下段の前、谷側は +Z。`base` は最下段の法面の下の標高、`at` と `turn` は全体の位置と向き。
- 寸法: `wide` と `deep` は段の内側の幅と奥行き。段ごとの `rise` は一つ下の段との高低差で、0.025〜6 m。`offset` は横のずれ、bow は中央を谷側へ張り出す長さ。単位はメートル。
- 輪郭: `outline` の各点は［横の位置、谷側の畦のずれ、山側の畦のずれ］。横は左端の −1 から右端の 1、畦のずれは谷側を正とするメートル値。二つの畦を別々に曲げると段の奥行きが場所によって変わる。
- 法面: `slope` は高さ1に対する水平長、`verge` は法面脇の平らな幅。段の `finish` は土の earth と石積みの stone。輪郭を持つ段同士は、向き合う畦の曲がりに沿って寄せて並ぶ。
- 作付け: `terraceFields` に段ごとに田畑と同じ作物の値を渡す。各段の土面に対して水深を指定し、`at` へ秒を渡すと葉や水面が動く。
- 段間の水路: `channels` ごとに上段の番号 `upper` を渡す。最下段を0とし、すぐ下の段につなぐ。横位置 `x`、水路の幅 `wide`、敷居の高さ `sill`、板の移動幅 lift の単位はメートル。
- 水門: gate を true にするか lift を渡すと落とし板が付く。両方を省くか gate を false にすると、敷居だけの越流口になる。irrigation の open に、時刻と水路の番号から0〜1を返す関数を置く。閉門すると流れが止まる。
- 水位: 水路でつないだ段の `waterDepth` は開始時の水深。`at` が各段の水深 `depths` と水路の状態 `flows` を返す。水路の `rate` は毎秒の立方メートル。
- 撮り方: 斜め手前から、下の段の石積みと上の段の水面を一緒に入れる。真上に近い角度では渡した曲がりと作付けの条が見える。

`works/<作品名>/` に置く例。上の田から土の出た下の田に水を送る。

[棚田を再生する JSON](../../../examples/film/terraced-paddy/main.json)

```json
{
	"format": "film",
	"needs": {
		"../../src/algorithms/farmland": ["terracePlan"],
		"../../film/farmland/terraces": ["terraceFields"]
	},
	"gives": ["placed"],
	"do": [{
		"def": "placed", "takes": ["scene"], "do": [
			{ "let": {
				"plan": "=terracePlan({steps:[{wide:8,deep:3,rise:.4,outline:[[-1,0,-.5],[0,.65,.2],[1,-.25,0]],finish:'stone'},{wide:7,deep:2.7,rise:.55,bow:.38},{wide:6.5,deep:2.6,rise:.88,outline:[[-1,-.2,0],[0,.44,-.35],[1,.14,-.2]]}],channels:[{upper:2,x:.7,wide:.74,gate:true,lift:.095},{upper:1,x:-.45,wide:.7,sill:.018}]})",
				"land": "=terraceFields(plan,[{kind:'rice',density:.72},{kind:'rice',density:.72},{kind:'rice',waterDepth:.18,density:.5}],83,{irrigation:{open:t=>Math.min(1,Math.max(0,t-.5)/2.5),timeScale:5.4}})"
			} },
			["scene.add", "=land.object"],
			{ "give": { "$fn": ["t"], "do": [
				["land.at", "=t"]
			] } }
		]
	}]
}
```

<!-- 確かめた版 08a325 -->
