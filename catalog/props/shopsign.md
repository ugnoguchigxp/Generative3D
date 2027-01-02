# 店先の立て看板（「万般の機械考案の依頼に応ず」の木の看板）

木の枠と足に、薄茶の板と灰色の小さな屋根が付き、「万般の機械考案の依頼に応ず」と筆文字で三行に縦書きしてある。
高さ2.35 m、幅1.64 mで大人より高い。裏は無地。田中久重が東京に開いた店の話に使う看板。

- 使える所: JSON の台本
- 別名: 看板、立て看板、店の看板、木の看板、縦書きの看板、店先、万般の機械考案の依頼に応ず、田中久重、からくり儀右衛門、東芝の始まり、明治の店、signboard、shop sign
- 向く: 通りの人が看板を見て、どんな店かを話す場面。語りで、店を開いたことと看板の言葉を見せる画
- 向かない: 字を自由に書き替える看板（文は変わらない）。好きな字を書くのは `props/board`
- 置き方: `stages/shopping-street`（`town` は `brick`）の `further`、人は `mid-street`。向きを指定しない寄りで字の面が映る
- 撮り方: 看板を狙う膝までの寄りか全身の寄りで、字が全部読める。胸までの寄りは上下が切れ、接写は字の一部になる

通りの男が、店先の看板を見て話す台本。このまま動く。

```json
{ "format": 2, "title": "店の看板", "seed": 1,
  "stages": {"ginza": {"name": "東京の通り", "like": "shopping-street", "values": {"town": "brick"}}},
  "cast": [{"id": "ann", "name": "男", "person": {"seed": 8411, "sex": 1, "age": 45, "blend": "eastAsian", "costume": "oldJapan.townsman"}}],
  "props": [{"id": "it", "name": "看板", "prop": "shopsign"}],
  "scenes": [{ "id": "s1", "title": "店の看板", "stage": "ginza", "time": "day", "seen": "as-film",
    "begins": { "at": {"ann": "mid-street", "it": "further"} },
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "it", "size": "knees"},
        {"id": "e2", "do": "look", "who": "ann", "at": "it"},
        {"id": "e3", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "on": "ann", "size": "whole"},
        {"id": "e5", "do": "say", "who": "ann", "text": "機械の相談なら、何でも引き受けるそうだ。"}] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "it", "size": "knees"},
        {"id": "e7", "do": "wait", "long": "long"}] }] }] }
```

<!-- 確かめた版 1-481851 -->
