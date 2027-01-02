# 1枚の紙（手紙・書き付け・地図・便箋・帳簿やノートにもなる）

字の列が書かれた紙1枚で、大きさは大人の手より一回り大きい（21×29 cm）。部屋では白く、屋外の日陰では青みがかって見える。
手に持つと手前に起こし、字は寄っても読めない線の集まり。値で地図、白紙、束、帳簿、ノートにもなる。

- 使える所: JSON の台本
- 別名: 紙、用紙、契約書、古文書、便箋、手紙、書き付け、置き手紙、小切手、地図、原稿、書類、メモ、帳簿、ノート、letter、paper、note、map
- 向く: 机の紙に筆記具で手紙や記録を書く場面。懐から手紙を出して相手に渡し、受け取った人が読んで表を見せる場面。落ちた紙を拾う場面
- 向かない: 字を観客に読ませる画（大きな英数字なら `props/wordmark`）。封筒を手で開ける画（海を渡る封書の模型は `props/inkpost`）。新聞は `props/newssheet`
- 置き方: `stages/room` で、机の紙は `table-middle`。人の手か懐に持たせて始めることもできる。懐の間は見えない
- 置き方: 渡すなら机を無し（値 table を none）にして、二人を `floor-middle` と `floor-middle-beside` に立たせる
- 撮り方: 出す、渡す、しまうは二人の膝上。相手を決めて見せると、見せる人の胸までの寄りで紙の表と顔が入る（決めないと、紙は横を向いて細い）。紙を狙った胸までの寄りは顔が切れる
- 撮り方: 書く場面は、紙を狙った接写を高い位置から撮ると、紙と両手が大きく入る。人を狙った膝上の `front` では、紙が画面の下で切れる
- 時間: 懐から出すのに3秒、しまうのに2.8秒、書くのに7.6秒。見せる間は台詞の終わりまで
- 注意: 書いても字は増えない。書く場面は値 `says` を `nothing` にした白紙か、書き終えた紙で撮る

| 値 `binding` | 姿 |
| --- | --- |
| `loose` | 1枚の紙 |
| `stack` | 少し厚い紙の束 |
| `ledger`、`notebook` | 開いた帳簿、ノート。赤いしおりが見える |
| `journal`、`article` | 雑誌（字が二段）、論文（一段）。どちらも赤いしおりが見える |
| `pad` | 上を輪で綴じた、罫線のメモ帳 |
| `grid` | 罫線の表の1枚 |

| 値 `says` | 紙の上 |
| --- | --- |
| `lines`、`words` | 細かい字の行、大きな字の行 |
| `columns` | 縦の列（昔の日本の書き方） |
| `map` | 太く折れ曲がる線。紙の端が反る |
| `nothing` | 白紙 |

値 `stuff` は色だけで、`pages` は薄い黄色、`kraft` は茶色。

アンが机で手紙を書き、書き終えて顔を上げる台本。このまま動く。

```json
{ "format": 2, "title": "手紙を書く", "seed": 1,
  "stages": {"heya":{"name":"食堂","like":"room","values":{"table":"wood","wide":8,"deep":7}}},
  "cast": [{"id":"ann","name":"アン","person":{"seed":1,"sex":0,"age":30}}],
  "props": [{"id":"note","name":"手紙","prop":"letter"},{"id":"pen","name":"ペン","prop":"pen"}],
  "scenes": [{ "id": "s1", "title": "手紙を書く", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at":{"ann":"behind-table","note":"table-middle","pen":"ann"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"note","size":"close","height":"high"},{"id":"e1-1","do":"use","who":"ann","what":"pen","how":"write","on":"note","grip":"tripod"}] },
      { "id": "b2", "events": [{"id":"e2-0","do":"shot","on":"ann","size":"chest"},{"id":"e2-1","do":"say","who":"ann","text":"これで、よし。忘れないうちに書けた。"}] }] }] }
```

- 地図に書きこむ: `note` に `"values": { "says": "map" }` を足す
- 帳簿をつける: `note` に `"values": { "binding": "ledger" }` を足す

<!-- 確かめた版 3-627896 -->
