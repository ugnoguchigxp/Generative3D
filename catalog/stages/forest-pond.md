# 森の奥の静かな池（桟橋と手漕ぎ舟）

背の高い木の森に囲まれた丸い池で、岸に白っぽい石が並ぶ。手前に砂の小道とベンチ、右に板の桟橋があり、左に手漕ぎ舟がつないである。橋は無い。どこの国とも決めない、森の作り物の景色。

- 使える所: JSON の台本
- 別名: 森の池、林の中の池、湖畔、山の湖、沼、泉のほとり、船着き場、釣り場、キャンプ場の水辺、森林の水辺、隠れ家の水辺、forest pond、woodland lake
- 向く: 祖父と孫が桟橋の先に立って、静かに話す場面
- 向かない: 泳ぐ、水に飛び込む場面（立てるのは岸と桟橋の上だけ。浅瀬に下りるなら `stages/river-bank`）
- 置き方: 桟橋の上は `jetty`・`jetty-beside`、岸の小道は `bank`
- 人の後ろ: 桟橋の二人の後ろは、池と石の岸と森の幹
- 撮り方: `on-the-jetty` は二人の全身と水面が入る。引きの `wide` では桟橋の人が小さい
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする
- 近い物: 睡蓮と緑の橋の明るい池は `stages/lily-pond`、山の滝つぼは `stages/waterfall-basin`

祖父のいる桟橋へ少年が来て、静けさを聞く台本。このまま動く。

```json
{ "format": 2, "title": "森の池の桟橋", "seed": 1,
  "cast": [
    {"id": "tome", "name": "祖父", "person": {"seed": 5, "sex": 1, "age": 68, "costume": "today.elder"}},
    {"id": "ken", "name": "少年", "person": {"seed": 4, "sex": 1, "age": 12, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "森の池の桟橋", "stage": "forest-pond", "time": "day", "seen": "as-film",
    "begins": {"at": {"tome": "jetty", "ken": "bank"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "walk", "who": "ken", "to": "jetty-beside"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "shot": "on-the-jetty"},
        {"id": "e4", "do": "look", "who": "tome", "at": "ken"},
        {"id": "e5", "do": "look", "who": "ken", "at": "tome"},
        {"id": "e6", "do": "wait", "long": "long"} ] },
      { "id": "b3", "events": [
        {"id": "e7", "do": "shot", "on": "tome", "size": "chest"},
        {"id": "e8", "do": "say", "who": "tome", "text": "静かだろう。魚の音も聞こえる。"} ] } ] }] }
```

<!-- 確かめた版 2-ac2d73 -->
