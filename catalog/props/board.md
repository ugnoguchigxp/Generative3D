# 字を書いた黒板・ホワイトボード（車輪の台付き・店先の立て看板）

手書きの字を載せる、幅約2 mで大人の背ほどの板。初めは木の枠と車輪の台が付いた緑の黒板で、受け皿に白墨と黒板消しがある。初めは何も書いていない。

- 使える所: JSON の台本
- 別名: 木目の板、イーゼル、三本脚、教室の黒板、黒板、ホワイトボード、白板、板書、看板、立て看板、メニュー看板、掲示板、ボード、板、手書きの文字、教材、道具、blackboard、whiteboard、chalkboard、signboard
- 向く: 先生が黒板にある式を使って三角形の面積を説明する授業。赤い大きな字の白板の前で締切を告げる会議。小さな看板で今日の品を知らせる店先
- 向かない: 人が字を書く、消す場面（その動きは無い）。立体の文字は `props/wordmark`
- 置き方: `stages/room`（机を無し（値 table を none）、幅9 m・奥行き8 m）の `floor-middle` に置き、人は `floor-middle-beside`。板は立ち位置の後ろに立つので、同じ立ち位置に人を置かない
- 注意: `stages/stone-square` の `tower` に置いて、向きを指定せずに撮ると、板の裏が映る
- 字: `words` に書き、240字まで。`\n` で改行、`{{ }}` で大きく、`[[ ]]` で別の色、`__ __` で下線。絵文字は「〓」になる。`letters` は字の高さ。狭い板では言葉の途中で折り返す
- 撮り方: 人と板の膝の寄り、板を狙う膝の寄りと全身で全文が読める。板を狙う胸の寄りは上の行が切れ、接写は下の枠だけ。人を狙う胸の寄りは字が端で切れる
- 近い物: 絵の載った画架は `props/artpanel`。写真と短い文を見せるなら `props/photo`

`kind` は `green`（緑の黒板）、`black`（黒い黒板）、`white`（金属の枠の白い板）、`wood`（木目の板）。`stands` を `easel` にすると三本脚の台、`posts` で二本の柱、`none` で部屋の壁に掛ける板になる。`runs` を `columns` にすると縦書き、`from` を `middle` にすると中央寄せの字になる。

先生が黒板の横で三角形の面積の求め方を説明する台本。このまま動く。

```json
{ "format": 2, "title": "黒板の前で", "seed": 1,
  "stages": {"r": {"name": "部屋", "like": "room", "values": {"style": "western", "table": "none", "wide": 9, "deep": 8, "high": 3.2}}},
  "cast": [{"id": "teacher", "name": "先生", "person": {"seed": 1, "sex": 0, "age": 30}}],
  "props": [{"id": "board", "name": "黒板", "prop": "board", "values": {"words": "{{三角形の面積}}\n底辺 × 高さ ÷ 2", "letters": 0.16}}],
  "scenes": [{ "id": "s1", "title": "黒板の前で", "stage": "r", "time": "day", "seen": "as-film",
    "begins": {"at": {"board": "floor-middle", "teacher": "floor-middle-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "teacher", "size": "knees", "with": "board"}, {"id": "e2", "do": "say", "who": "teacher", "text": "三角形の面積は、こう計算します。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "board", "size": "knees"}, {"id": "e4", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "teacher", "size": "chest"}, {"id": "e6", "do": "say", "who": "teacher", "text": "最後に、二で割るのを忘れずに。"}]} ] }] }
```

- 白板にする: `board` の `values` に `"kind": "white", "ink": "red"` を足す
- 店先の看板にする: `values` に `"kind": "black", "stands": "easel", "wide": 0.6, "face": 0.8, "up": 0.45` を足す（狭いので `words` も「本日のスープ」ほどに短くする）

<!-- 確かめた版 1-c754e9 -->
