# 空から降る魔法の光の柱

相手の上から柔らかな光の柱が降り、足元に光の輪が広がって、細かな粒が舞う。人は白く輝き、やがて元に戻る。色は暖かい金色か、冷たい青白。時代や国を選ばない空想の魔法。

- 使える所: JSON の台本
- 別名: 光の魔法、聖なる光、祝福、癒やし、回復魔法、ヒール、天の光、光の柱、後光、神の降臨、奇跡、holy light、blessing、heal
- 向く: 弟子が光を浴びて祝福され、ほほえむ。神や精霊が姿を現す前触れ
- 向かない: 人に当て続けるスポットライト（3.5秒で消える）。当て続けるのは照明の演出
- 置き方: 放つ人を書かず相手だけでも使える。例は夜の `stages/stone-square`
- 時間: 1秒ためる。3 m 先の相手には1.3秒で届き、3.5秒で消え終わる
- 撮り方: 相手一人の全身で柱が収まる。広がった足元の輪は手前が下の端で切れる。光の中では相手の顔が白っぽくなる
- 値: `size` は0.6〜1.5で大きさ。`tone` は `warm` が金色、`cool` が青白
- 近い物: `spells/thunder` は枝分かれする鋭い稲妻で、相手が驚く。柔らかな柱で包むのは、こちら

夜の広場で、弟子に光が降り、うれしそうにする台本。このまま動く。

```json
{ "format": 2, "title": "光", "seed": 1,
  "cast": [
    {"id": "master", "name": "師匠", "person": {"seed": 8, "sex": 1, "age": 60, "costume": "medieval.wizard"}},
    {"id": "pupil", "name": "弟子", "person": {"seed": 31, "sex": -1, "age": 19, "costume": "medieval.townsfolk"}}
  ],
  "props": [],
  "scenes": [
    { "id": "s1", "title": "光", "stage": "stone-square", "time": "night", "seen": "as-film", "begins": {"at": {"master": "meeting", "pupil": "square-beside"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "pupil", "size": "whole"},
          {"id": "e2", "do": "cast", "how": "light", "on": "pupil"},
          {"id": "e3", "do": "feel", "who": "pupil", "mood": "glad"}
        ] },
        { "id": "b2", "events": [
          {"id": "e4", "do": "shot", "on": "pupil", "size": "chest"},
          {"id": "e5", "do": "wait", "long": "long"}
        ] }
      ] }
  ] }
```

- 月のような冷たい光にする: `e2` に `"values": { "tone": "cool" }` を足す

<!-- 確かめた版 1-392e7f -->
