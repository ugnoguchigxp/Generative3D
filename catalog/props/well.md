# 石の井戸（屋根と、綱で下げた桶のある丸い井戸）

灰色の石の丸い囲いに二本の柱が立ち、茶色い切妻屋根の下に、木の桶が綱で下がる。
囲いの中に水面がある。高さ2.3 m、幅約1.6 m。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 井戸、つるべ井戸、釣瓶、水くみ場、掘り抜き井戸、井筒、村の井戸、中庭の井戸、水源、願いの井戸、well、water well、wishing well
- 向く: 村の道ばたや庭先の井戸を、そばに立つ人と見せる画
- 向かない: 桶を下ろして水をくむ場面（何も動かない）
- 置き方: 地面に置く。`stages/farmland` では井戸を `on-the-path`、人を `on-the-path-left`
- 値: `over` を `beam` にすると屋根が無くなり横木だけになる。`wide`（0.9〜1.4 m）、`high`（上の端まで、1.9〜2.9 m）
- 撮り方: 全身の寄りや引きで屋根から囲いまで入る。胸までの寄りは屋根の上が切れる
- 近い物: 水があふれ落ちる泉は `props/fountain`。初めから井戸がある舞台は `stages/mud-village` と `stages/log-yard`

畑の道の井戸を、そばの人と見せる台本。このまま動く。

```json
{ "format": 2, "title": "村はずれの井戸", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "well", "name": "井戸", "prop": "well"}],
  "scenes": [{ "id": "s1", "title": "村はずれの井戸", "stage": "farmland", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "on-the-path-left", "well": "on-the-path"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "well", "size": "whole", "with": "ann"}, {"id": "e2", "do": "say", "who": "ann", "text": "古い井戸があります。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "well", "size": "far"}, {"id": "e4", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-90e5b9 -->
