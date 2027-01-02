# 街灯・石灯籠・たいまつ（通りや庭に立てる灯り）

地面に立つ灯り。初めはガス灯で、六角のガラス箱と三角の屋根が黒い鉄の柱に載る。高さ3.5 m。
値で丸い灯、平たい円盤の今の街灯、灰色の石灯籠、たいまつになる。飾りの少ない簡素な絵柄。

- 使える所: JSON の台本
- 別名: 街灯、街路灯、外灯、ガス灯、灯籠、石灯籠、灯ろう、松明、たいまつ、篝火の柱、lamppost、street lamp、torch
- 向く: 夕暮れの道で、人が街灯のそばに立って待つ場面
- 向く: 庭に石灯籠を置く画、遺跡の入口にたいまつを立てる画
- 向かない: 灯をともして周りを照らす場面（点けも消しもできない）。手に持つ灯りは `props/handcandle`
- 置き方: 地面に置く。`stages/farmland` では人を `on-the-path`、灯を `on-the-path-beside` にすると並んで立つ
- 値: `high` は全体の高さ（1.2〜4 m）。石灯籠は高さ3.5 mだと幅が1.4 mになるので、庭に置くなら1.5にする
- 撮り方: 全身の寄りか引きで柱の全体が入る。接写は柱だけが映る
- 近い物: 初めから街灯の立つ石の町は `stages/stone-town`（値 `lamp` で同じ5種を選ぶ）

| 値 `kind` | 姿 |
| --- | --- |
| `gas`（初め） | 六角のガラス箱と鉄の屋根 |
| `globe` | 鉄の柱の上の丸い玉 |
| `modern` | まっすぐな細い柱の上の平たい円盤 |
| `stone` | 台、柱、窓のある火袋、屋根の石灯籠 |
| `torch` | 茶色の棒の先の受け皿と、とがった淡い色の炎 |

夕暮れの道で、街灯のそばに立つ台本。このまま動く。

```json
{ "format": 2, "title": "街灯の下", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "lamp", "name": "ガス灯", "prop": "lamppost"}],
  "scenes": [{ "id": "s1", "title": "街灯の下", "stage": "farmland", "time": "evening", "seen": "as-film",
    "begins": {"at": {"ann": "on-the-path", "lamp": "on-the-path-beside"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "lamp", "size": "whole", "with": "ann"}, {"id": "e2", "do": "say", "who": "ann", "text": "この灯りの下で待っています。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "lamp", "size": "far"}, {"id": "e4", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-8abdab -->
