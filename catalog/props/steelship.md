# 大きな銀色のロケットの足もと（太い円筒の胴と、下の鉄の輪）

板の継ぎ目が入った銀灰色の太い円筒が、短い脚の並ぶ鉄の輪の上に立つ。
差し渡し約9 m、高さ約16 m で、上は平らに切れている。下に立つ人はとても小さく見える。

- 使える所: JSON の台本
- 別名: 銀色のロケット、ロケット、宇宙船、大型ロケット、巨大ロケット、ロケットの胴、ロケット工場の外、鋼の船、円筒のタンク、サイロ、starship、rocket、spaceship
- 向く: 砂漠の発射場で、巨大なロケットの足もとに立って人が話す場面
- 向かない: 先端や全体の形、打ち上がる動きを見せる画。打ち上がる小型ロケットは `props/rocketpad`
- 置き方: `stages/sand-road` の `off-the-road` に置く。足もとで話す2人は `road-middle` と `road-middle-beside`、1人なら `road-quarter`
- 撮り方: 引きで全体が入り、膝まででも胴の上まで写る。胸までは上が切れる。人の胸までは横から（`from` を `side`）
- 注意: `road-middle` で船を向く人を正面から寄ると、カメラが胴の中に入り、灰色一色になる。物を狙った接写も同じ
- 近い物: 横に寝た胴は `props/rocketbody`、落ちた残骸は `props/wreck`

砂の道で、アンがロケットの足もとを見上げる台本。このまま動く。

```json
{ "format": 2, "title": "ロケットの足もと", "seed": 1,
  "stages": {},
  "cast": [
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}}],
  "props": [{"id": "ship", "name": "銀色のロケット", "prop": "steelship"}],
  "scenes": [
    { "id": "s1", "title": "砂の道", "stage": "sand-road", "time": "day", "seen": "as-film",
      "begins": {"at": {"ann": "road-quarter", "ship": "off-the-road"}, "faces": {"ann": "ship"}},
      "beats": [
        { "id": "b1", "events": [
          {"id": "e1", "do": "shot", "on": "ship", "size": "whole"},
          {"id": "e2", "do": "say", "who": "ann", "text": "見上げるほど、大きい。"},
          {"id": "e3", "do": "wait", "long": "long"}] },
        { "id": "b2", "events": [
          {"id": "e4", "do": "shot", "on": "ship", "size": "knees", "height": "low"},
          {"id": "e5", "do": "wait", "long": "long"}] },
        { "id": "b3", "events": [
          {"id": "e6", "do": "shot", "on": "ann", "size": "chest", "from": "side"},
          {"id": "e7", "do": "say", "who": "ann", "text": "これが、私たちの船だ。"}] } ] }] }
```

<!-- 確かめた版 1-0dac1f -->
