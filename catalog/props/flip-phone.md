# 折りたたみ式のガラケー（開くと画面とテンキー）

赤紫の小さな携帯電話で、閉じると外側に小窓とカメラがある。開くと上に色の画面、下に銀色のボタンが並ぶ。
閉じた長さは約10 cm。折りたたみ式が使われた時代の、簡素な絵柄の小道具。

- 使える所: JSON の台本
- 別名: ガラケー、折りたたみ携帯、二つ折り携帯、携帯電話、携帯、モバイル、フィーチャーフォン、メール、着信、携帯を開く、パカパカ、flip phone、mobile phone
- 向く: 机の携帯が鳴り、人が開いて画面を見てから手に取る場面
- 向かない: 手に持ったまま開け閉めする場面（両手がふさがり検査で落ちる）。耳に当てる話は `props/phone`
- 置き方: `stages/room`（幅8・奥行き7）の机の `table-middle` に置き、人は `behind-table`。開いてから手に取る
- 撮り方: 開ける、手に取る動きは人と物の全身。開いた姿は物を狙う接写。手に持つと接写で画面が見える
- 注意: `behind-table` に立つ人は、後ろの腰掛けに脚が重なる
- 近い物: `props/smartphone` は開閉しない平らな今の物。`props/brick-phone` は長いアンテナの大型の初期の携帯

人が机の携帯を開き、手に取る台本。このまま動く。

```json
{ "format": 2, "title": "携帯を開く", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"wide": 8, "deep": 7}}},
  "cast": [{"id": "ann", "name": "美咲", "person": {"seed": 3, "sex": 0, "age": 27, "costume": "today.office"}}],
  "props": [{"id": "it", "name": "携帯", "prop": "flip-phone"}],
  "scenes": [{ "id": "s1", "title": "携帯を開く", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "behind-table", "it": "table-middle"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e2", "do": "say", "who": "ann", "text": "あ、携帯が鳴ってる。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "whole", "with": "it"}, {"id": "e4", "do": "use", "who": "ann", "what": "it", "how": "open"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "it", "size": "close"}, {"id": "e6", "do": "wait", "long": "long"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ann", "size": "whole", "with": "it"}, {"id": "e8", "do": "pickUp", "who": "ann", "what": "it"}]},
      {"id": "b5", "events": [{"id": "e9", "do": "shot", "on": "it", "size": "close"}, {"id": "e10", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 1-666559 -->
