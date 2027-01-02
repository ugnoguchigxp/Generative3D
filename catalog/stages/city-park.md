# 木立と湖のある、町の公園の小道

砂利の小さな広場から道が木々の間へ伸び、芝生の向こうに湖が帯のように見える。丸い街灯、木のベンチ、植木鉢、くず入れがある。建物は無い。

- 使える所: JSON の台本
- 別名: 公園、町の公園、都会の公園、並木道、遊歩道、散歩道、木立、芝生、ベンチのある公園、夕暮れの公園、待ち合わせの公園、city park、sunset park、garden path
- 向く: 二人が夕日の公園を帰り道に歩いて立ち話をする場面。散歩の途中で出会う場面、仕事帰りの会話
- 向かない: 湖の水ぎわに立つ、舟を浮かべる場面（湖は遠くに見える）。水のそばは `stages/forest-pond`
- 置き方: `on-the-path-left` と `on-the-path-right` から歩き寄り、`on-the-path` と `on-the-path-beside` で向き合う
- 人の後ろ: 木立、ベンチ、街灯、芝生と湖
- 撮り方: 歩いて来る二人は引き、話す顔は相手の肩越しか胸までの寄り
- 値: `sunset` を `ahead` にすると、夕方は正面の空に沈む日が見える
- 時間: 雨の日は空が暗く、砂利に水たまりができる
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする。`winter` で葉が落ちる
- 近い物: 畑の中の道は `stages/farmland`、睡蓮の池と橋は `stages/lily-pond`

夕方の公園で、左右から歩いてきた二人が話す台本。このまま動く。

```json
{ "format": 2, "title": "夕日の公園", "seed": 1,
  "stages": {"park": {"name": "夕方の公園", "like": "city-park", "values": {"sunset": "ahead"}}},
  "cast": [
    {"id": "yui", "name": "ユイ", "person": {"seed": 1, "sex": 0, "age": 28, "costume": "today.everyday"}},
    {"id": "sota", "name": "ソウタ", "person": {"seed": 2, "sex": 1, "age": 30, "costume": "today.smart"}} ],
  "props": [],
  "scenes": [
    {"id": "s1", "title": "公園", "stage": "park", "time": "evening", "seen": "as-film", "begins": {"at": {"yui": "on-the-path-left", "sota": "on-the-path-right"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "yui", "to": "on-the-path"},
        {"id": "e3", "do": "walk", "who": "sota", "to": "on-the-path-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "look", "who": "yui", "at": "sota"},
        {"id": "e5", "do": "look", "who": "sota", "at": "yui"},
        {"id": "e6", "do": "shot", "on": "yui", "with": "sota", "how": "over-shoulder"},
        {"id": "e7", "do": "say", "who": "yui", "text": "日が長くなったね。"} ] },
      { "id": "b3", "events": [
        {"id": "e8", "do": "shot", "on": "sota", "size": "chest"},
        {"id": "e9", "do": "say", "who": "sota", "text": "もう少し、歩いて帰ろうか。"} ] },
      { "id": "b4", "events": [
        {"id": "e10", "do": "shot", "shot": "medium"},
        {"id": "e11", "do": "wait", "long": "long"} ] } ] }] }
```

- 雨の日にする: 場面に `"weather": "rain"` を足す

<!-- 確かめた版 2-0e09a6 -->
