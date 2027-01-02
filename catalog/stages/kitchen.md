# 流しとこんろと冷蔵庫のある、いまの家の台所

白い壁と板の床の部屋で、窓の下に流しとこんろの調理台があり、右に冷蔵庫、左に食器棚が立つ。手前に食卓と丸椅子があり、手前の壁は無い。いまの小さな家の台所。

- 使える所: JSON の台本
- 別名: 台所、キッチン、ダイニングキッチン、勝手場、お勝手、炊事場、流し台のある部屋、家の食堂、現代の家、kitchen、dining kitchen
- 向く: 親が流しで手を洗い、子が食卓で話しかける場面。朝の支度やお茶いれを見せる場面
- 向かない: 土間とかまどのある昔の台所（代わりは `stages/old-house`）。店の厨房
- 置き方: 洗う人は `sink`、火を使う人は `cooker`。食卓で待つ人は `dining` で、丸椅子 `table-stool` に座る
- 備え付け: 蛇口 `tap`、こんろの火 `fire`、冷蔵庫 `icebox`、灯り `light`。灯りは夕方と夜は初めからつく
- 時間: 蛇口の水を出して手を洗い、止めるまで約14秒
- 注意: 流しの前の人は奥を向く。客席に背を向けるので、手元は調理台に沿った寄りで、横から撮る
- 人の後ろ: 流しの前の人の後ろは、窓と壁の時計、小物の棚
- 撮り方: 調理台に沿った寄りで、手と蛇口の水が見える。話す顔は、その人への胸までの寄り
- 近い物: 台所でない室内は `stages/room`

母が流しで手を洗い、食卓の息子と話す台本。このまま動く。

```json
{ "format": 2, "title": "洗いながら話す", "seed": 1,
  "cast": [{"id": "ann", "name": "母", "person": {"seed": 1, "sex": 0, "age": 40, "costume": "today.everyday"}},
    {"id": "ben", "name": "息子", "person": {"seed": 2, "sex": 1, "age": 12, "costume": "today.child"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "台所", "stage": "kitchen", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "sink", "ben": "dining"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "sit", "who": "ben", "on": "table-stool", "already": true},
        {"id": "e2", "do": "shot", "shot": "counter"},
        {"id": "e3", "do": "use", "who": "ann", "what": "tap", "how": "turn-on"}] },
      { "id": "b2", "events": [{"id": "e4", "do": "shot", "shot": "counter"},
        {"id": "e5", "do": "use", "who": "ann", "what": "tap", "how": "wash"}] },
      { "id": "b3", "events": [{"id": "e6", "do": "shot", "shot": "counter"},
        {"id": "e7", "do": "use", "who": "ann", "what": "tap", "how": "turn-off"}] },
      { "id": "b4", "events": [{"id": "e8", "do": "shot", "shot": "medium"},
        {"id": "e9", "do": "look", "who": "ben", "at": "ann"},
        {"id": "e10", "do": "say", "who": "ben", "text": "今日の晩ご飯は、なに？"}] },
      { "id": "b5", "events": [{"id": "e11", "do": "shot", "on": "ann", "size": "chest"},
        {"id": "e12", "do": "look", "who": "ann", "at": "ben"},
        {"id": "e13", "do": "say", "who": "ann", "text": "カレーよ。手を洗ってね。"}] }] }] }
```

<!-- 確かめた版 4-797d74 -->
