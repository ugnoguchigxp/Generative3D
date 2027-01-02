# 値で作る室内（洋間、和室、事務所、倉庫などの部屋）

机と丸椅子2脚、扉、窓、天井の灯りがある部屋。初めは白い壁と寄木の床の洋間。
`style` で和室、石の城、ガレージ、今の事務所などに姿が替わる。

- 使える所: JSON の台本
- 別名: 部屋、室内、家の中、洋間、和室、座敷、居間、書斎、研究室、事務所、オフィス、倉庫、ガレージ、ロフト、中世の部屋、room、office
- 向く: 先生と生徒が机に並んで座って相談する場面。戸口の人が灯りをつけてから席に着く場面
- 向かない: 飛行機の中の場面。代わりは `stages/cockpit`
- 置き方: `stages/room`。机の向こうは `behind-table`・`behind-table-beside`、戸口は `inside-door`、真ん中は `floor-middle`
- 値: 幅 `wide`・奥行き `deep`・高さ `high`（初めは 6・5・2.7 m）、`style`、机の有無 table（`wood`・`four`・`none`）、窓の外 `outside`
- 窓の外: `outside` で山、都市、森、池、海、庭などに、`season` で季節が替わる。障子の紙は外を通さない
- 組み立て: 机と立ち位置を自分で決めるなら `stages` に `set` を書く（教室、法廷、店、病室など。[部屋を組み立てる](../../docs/play.md#部屋を組み立てる)）。備え付けの机と6つの立ち位置は無くなる
- 撮り方: 机に着いた二人は `at-the-table`。`medium` は机の向こうに座る人が端に外れる
- 時間: 灯りのスイッチを押す動きは約3秒
- 注意: 小さくて机と立ち位置が入らない部屋は、入るまで広がり、それでも足りなければ柱、扉、窓などが減る
- 注意: `medieval` の部屋には、灯りのスイッチが無い

| 値 `style` | 姿 |
| --- | --- |
| `western`、`period-office`、`office` | 白い洋間、緑の壁にカーテンと帳簿の棚の昔の事務室、青灰の壁にブラインドとファイル棚の事務所 |
| `japanese`、`chinese`、`middle-eastern` | 畳と障子に座卓、赤い柱と丸い戸口、馬蹄形の窓とタイル |
| `medieval`、`loft` | 石壁とろうそくの輪、レンガの壁と大きな格子窓 |
| `garage`、`warehouse` | 車の戸があるガレージ、シャッターのある鋼の高い倉庫 |

戸口の人が灯りをつけ、先生の隣に座って相談する台本。このまま動く。

```json
{ "format": 2, "title": "放課後の相談", "seed": 1,
  "stages": { "study": {"name": "勉強部屋", "like": "room", "values": {"outside": "pond", "season": "autumn"}} },
  "cast": [{"id": "sen", "name": "先生", "person": {"seed": 2, "sex": 1, "age": 50, "costume": "today.office"}},
    {"id": "mio", "name": "ミオ", "person": {"seed": 1, "sex": 0, "age": 20, "costume": "today.everyday"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "放課後の相談", "stage": "study", "time": "day", "seen": "as-film",
    "begins": {"at": {"sen": "behind-table", "mio": "inside-door"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "sit", "who": "sen", "on": "table-seat", "already": true},
        {"id": "e3", "do": "use", "who": "mio", "what": "light", "how": "turn-on"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "shot": "wide"},
        {"id": "e5", "do": "walk", "who": "mio", "to": "behind-table-beside"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "shot": "at-the-table"},
        {"id": "e7", "do": "sit", "who": "mio", "on": "table-seat-beside"} ] },
      { "id": "b4", "events": [
        {"id": "e8", "do": "shot", "shot": "at-the-table"},
        {"id": "e9", "do": "say", "who": "mio", "text": "先生、相談があります。"} ] },
      { "id": "b5", "events": [
        {"id": "e10", "do": "shot", "on": "sen", "size": "chest"},
        {"id": "e11", "do": "say", "who": "sen", "text": "ゆっくり聞こう。"} ] } ] }] }
```

- 和室にする: `stages` の `values` に `"style": "japanese"` を足す（座布団と座卓になる）

<!-- 確かめた版 3-c5a70e -->
