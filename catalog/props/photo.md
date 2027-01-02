# 馬か車の写真を映した立て画面（下に説明の帯、隅に小さな印）

黒い2本脚の横長の画面。丘の前の茶色い馬か、道の上の赤い車を平塗りの絵で映し、下の白い帯に文が出る。右下に白い棒と丸が並ぶ黒い札がある。高さは約1.9 m。実際の研究の写真ではない。

- 使える所: JSON の台本
- 別名: 写真、写真の画面、画像、パネル、スクリーン、ディスプレイ、掲示、展示パネル、馬の写真、車の写真、透かし文字、画像認識、AI、賢いハンス、photo、photograph、picture、screen
- 向く: コンピューターが写真の隅の小さな文字で馬と見分けていた話。車の写真の下に「これは、馬」と出る取り違えの画
- 向かない: 馬と車のほかの写真を映す場面（`shows` は2つだけ）。四人の顔写真を貼った小さな台紙は `props/photoboard`
- 置き方: `stages/room`（机を無し（値 table を none）、幅9 m・奥行き6 m）の `floor-middle` に置き、人は `floor-middle-beside`。裏は無地で、`by-the-window` に置くと裏が客席を向く
- 値: `says` が帯の文で、空なら無地の帯になる。`mark` を `no` にすると右下の札が消える
- 撮り方: 向き（`from`）を書かずに画面を狙うと、正面から写る。人と一緒の膝の寄りと、画面を狙う全身・膝の寄りは全体が入る。画面を狙う胸の寄りは上が切れ、接写は馬の脚と帯の字だけ
- 近い物: 大きな字の文だけを見せるなら `props/board`

人が馬の写真の画面の横で、帯の文と隅の字のことを話す台本。このまま動く。

```json
{ "format": 2, "title": "馬の写真", "seed": 1,
  "stages": {"r": {"name": "部屋", "like": "room", "values": {"style": "western", "table": "none", "wide": 9, "deep": 6, "high": 3.6}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}}],
  "props": [{"id": "screen", "name": "写真の画面", "prop": "photo", "values": {"shows": "horse", "says": "これは、馬"}}],
  "scenes": [{ "id": "s1", "title": "馬の写真", "stage": "r", "time": "day", "seen": "as-film",
    "begins": {"at": {"screen": "floor-middle", "ann": "floor-middle-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees", "with": "screen"}, {"id": "e2", "do": "say", "who": "ann", "text": "この写真には、馬と書いてあります。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "screen", "size": "whole"}, {"id": "e4", "do": "wait", "long": "long"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e6", "do": "say", "who": "ann", "text": "隅の小さな字にも、気をつけて。"}]},
      {"id": "b4", "events": [{"id": "e20", "do": "shot", "on": "screen", "size": "knees"}, {"id": "e21", "do": "wait", "long": "long"}]} ] }] }
```

- 車の取り違えにする: `screen` の `values` の `shows` を `car` にする
- 隅の字を消す: `values` に `"mark": "no"` を足し、隅の字にふれる台詞を「下の字も、よく読んでください。」に替える

<!-- 確かめた版 2-304554 -->
