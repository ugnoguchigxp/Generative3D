# 数字の並んだ開いたノート（記録帳・航海の記録）

紺の表紙の薄いノートが開いて置かれ、白い紙に短い線の列が数字のように並ぶ。字は読めない。
幅34 cmの机の上の大きさで、船の記録係が使うノート。簡素な絵柄。

- 使える所: JSON の台本
- 別名: ノート、帳面、記録帳、記録ノート、航海日誌、日誌、帳簿、数字の表、記録をつける本、メモ帳、notebook、logbook、ledger
- 向く: 船橋で記録係が数字を書く場面。数字の並ぶノートを大きく見せる場面
- 向かない: ページをめくる、手に持って読む場面（持てない）
- 置き方: `stages/ship-bridge`（値 kind を iwo-jima）の `bridge-chart-beside`
- 撮り方: ノートを狙った胸までの寄りで、机の上のノートの全体が見える。向きを指定しないと、書く人の腕が手前に入る。`back` なら腕に隠れない
- 近い物: 絵をかくノートは `props/sketchbook`

船橋で記録係が数字のノートに書き足す台本。このまま動く。

```json
{ "format": 2, "title": "数字を書く", "seed": 1,
  "stages": {"bridge":{"name":"船橋","like":"ship-bridge","values":{"kind":"iwo-jima","shore":"harbour","motion":"underway"}}},
  "cast": [{"id":"recorder","name":"記録係","person":{"seed":7105,"sex":1,"age":20,"costume":"today.worker"}}],
  "props": [{"id":"notes","name":"数字のノート","prop":"logbook"},{"id":"pencil","name":"鉛筆","prop":"pen","values":{"like":"pencil"}}],
  "scenes": [{ "id": "s1", "title": "数字を書く", "stage": "bridge", "time": "day", "seen": "as-film",
    "begins": {"at":{"recorder":"bridge-chart-beside","notes":"bridge-chart-beside","pencil":"recorder"},"faces":{"recorder":"notes"}},
    "beats": [
      { "id": "b1", "events": [
        {"id":"e1","do":"shot","on":"recorder","size":"knees"},
        {"id":"e2","do":"use","who":"recorder","what":"pencil","how":"write","on":"notes","grip":"tripod"},
        {"id":"e3","do":"say","who":"recorder","text":"この数字も、書いておこう。"} ] },
      { "id": "b2", "events": [
        {"id":"e4","do":"shot","on":"notes","size":"chest"},
        {"id":"e5","do":"narrate","text":"数字が、たてにならんでいます。"},
        {"id":"e6","do":"wait","long":"long"} ] } ] }] }
```

<!-- 確かめた版 1-b38c57 -->
