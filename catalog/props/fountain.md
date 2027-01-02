# 噴水（石の水盤と、水があふれ落ちる受け皿のある泉）

丸い石の水盤の中央に柱が立ち、上下2段の皿から細い水の筋が輪になって落ちる。水は淡い青。
高さ1.9 m、幅2.4 m。ヨーロッパの町の広場にあるような形で、なめらかな簡素な絵柄。

- 使える所: JSON の台本
- 別名: 噴水、泉、噴水池、水盤、二段噴水、石の泉、広場の噴水、庭園の噴水、公園の噴水、水場、fountain、water fountain、basin
- 向く: 広場の噴水のそばで、人が待ち合わせの話をする画
- 向かない: 水が流れて動く画（水の筋も水面も止まっている）
- 置き方: 地面に置く。`stages/stone-square` では噴水を `square`、人を `meeting`
- 値: `high`（1〜2.6 m）、`wide`（1.6〜3 m）、`bowls`（`one` 1段・`two` 2段）、`basin`（`round` 丸・`eight-sided` 八角・`square` 四角）
- 撮り方: 全身の寄りや引きで水盤から皿の上まで入る。胸までの寄りは上が切れる
- 近い物: 初めから泉のある石の町の広場は `stages/stone-town`

広場の噴水の前で、人が話す台本。このまま動く。

```json
{ "format": 2, "title": "広場の噴水", "seed": 1,
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "fountain", "name": "噴水", "prop": "fountain"}],
  "scenes": [{ "id": "s1", "title": "広場の噴水", "stage": "stone-square", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "meeting", "fountain": "square"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "fountain", "size": "whole", "with": "ann"}, {"id": "e2", "do": "say", "who": "ann", "text": "噴水の前で会いましょう。"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "fountain", "size": "far"}, {"id": "e4", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-653e56 -->
