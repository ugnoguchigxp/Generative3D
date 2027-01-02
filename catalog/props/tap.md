# 台所の蛇口（流しの水栓。水を出す、手を洗う、止める）

いまの家の流しに付いた、手前へ曲がった金属の管の蛇口で、根元の横にレバーがある。レバーを押すと、細く透けた水が流しへ落ち続ける。色を抑えた平らな陰影の絵柄で、高さは手のひらより少し大きいほど。

- 使える所: JSON の台本
- 別名: 蛇口、水道、水道の蛇口、水栓、流しの蛇口、キッチンの水栓、カラン、水回りの設備、faucet、water tap、kitchen sink tap
- 向く: 台所で人が水を出して手を洗い、止める場面。料理の前の手洗いを、順番どおりに見せる場面
- 向かない: コップややかんに蛇口から水をくむ場面（使い方は、出す・止める・洗うだけ）。注ぐ画は `props/kettle` から器へ
- 置き方: 舞台 `stages/kitchen` の備え付けで、備え付けの名前は tap。小道具の欄には書けず、置き場所や値も台本では変えられない。使う人は立ち位置 `sink`
- 撮り方: 見る場所 `counter` で蛇口、水、使う人の横顔が入る。`wide` では使う人の背中に隠れる。寄りは蛇口の名前を狙えないので、舞台の見る場所を選ぶ
- 注意: 長い髪の人は、かがむと顔が髪に隠れる。顔を見せるなら短い髪の人にする
- 近い物: 水を張って手や物を洗う木の器は `props/tub`
- 時間: 出すのも止めるのも約3秒、手を洗うのは約7秒。水は止めるまで流れ続ける

短い髪の人が、水を出して手を洗い、止める台本。このまま動く。

```json
{ "format": 2, "title": "手を洗う", "seed": 1,
  "cast": [{"id": "ken", "name": "ケン", "person": {"seed": 2, "sex": 1, "age": 32, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "台所", "stage": "kitchen", "time": "day", "seen": "as-film",
    "begins": {"at": {"ken": "sink"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "shot": "counter"}, {"id": "e2", "do": "say", "who": "ken", "text": "まず、手を洗います。"}, {"id": "e3", "do": "use", "who": "ken", "what": "tap", "how": "turn-on"}]},
      {"id": "b2", "events": [{"id": "e4", "do": "shot", "shot": "counter"}, {"id": "e5", "do": "use", "who": "ken", "what": "tap", "how": "wash"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "shot": "counter"}, {"id": "e7", "do": "use", "who": "ken", "what": "tap", "how": "turn-off"}]},
      {"id": "b4", "events": [{"id": "e8", "do": "shot", "shot": "counter"}, {"id": "e9", "do": "say", "who": "ken", "text": "これでよし。"}, {"id": "e10", "do": "wait", "long": "long"}]} ] }] }
```

- 夜にする: 場面の `time` を `night` にする

<!-- 確かめた版 1-f93538 -->
