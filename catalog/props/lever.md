# 橋を動かす操作レバー（床の台に立つ鉄のレバー）

黒い鉄の台から、腰の高さほどのレバーが立つ。人が握って倒すと、水路の跳ね橋が両岸へ跳ね上がり、戻すと下りる。高さは約1 mで、色を抑えた簡素な絵柄。

- 使える所: JSON の台本
- 別名: レバー、操作レバー、操作桿、ハンドル、開閉レバー、切り替えレバー、てこの取っ手、橋を開ける装置、lever、control lever、drawbridge control
- 向く: 川や運河の番人がレバーを倒して跳ね橋を開け、舟を通す間だけ開けて閉じる場面
- 向かない: 部屋の明かりを点ける小さなスイッチ（`props/toggle`）。橋の無い舞台で機械を動かす画（このレバーだけを床に置くことはできない）
- 置き方: 舞台 `stages/bascule-bridge` か `stages/dutch-canal` の備え付けで、備え付けの名前は drawbridge。小道具の欄には書けない。使う人は立ち位置 `left-bank-beside`
- 撮り方: 人を狙った全身の寄りで、レバーを握る手と顔が映る。膝までの寄りはレバーの先しか映らない。橋の動きは引きの `wide` で見せる
- 時間: レバーを倒すのは約3秒、橋が動き終わるまで約7秒。開いた橋は閉じるまで開いたまま

人がレバーで橋を開け、また閉じる台本。このまま動く。

```json
{ "format": 2, "title": "橋を開ける", "seed": 1,
  "stages": {"canal": {"name": "水路", "like": "bascule-bridge"}},
  "cast": [{"id": "ken", "name": "ケン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "水路", "stage": "canal", "time": "day", "seen": "as-film",
    "begins": {"at": {"ken": "left-bank-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ken", "size": "whole"}, {"id": "e2", "do": "say", "who": "ken", "text": "橋を開けるよ。"}, {"id": "e3", "do": "use", "who": "ken", "what": "drawbridge", "how": "open"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "shot": "wide"}, {"id": "e5", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ken", "size": "whole"}, {"id": "e7", "do": "say", "who": "ken", "text": "今度は閉めよう。"}, {"id": "e8", "do": "use", "who": "ken", "what": "drawbridge", "how": "close"}]},
      {"id": "b4", "events": [{"id": "e9", "do": "shot", "shot": "wide"}, {"id": "e10", "do": "wait", "long": "long"}]} ] }] }
```

- オランダ風の橋にする: 舞台の `like` を `dutch-canal` にする
- 開いた橋を閉じるだけにする: `begins` の `are` で `drawbridge` を `open` にし、初めの2拍を消し、台詞の「今度は」を取る

<!-- 確かめた版 1-480283 -->
