# 片手で構える拳銃（ピストル・リボルバー）

黒い拳銃で、くるみ色の握りと引き金の輪がある。長さは約20 cm。
初めは平たい形で、リボルバーや西部劇のシングルアクションアーミー風の形を選べる。
西部劇の衣装には空の革ホルスターと、小道具を右腰に収めたホルスターがある。

- 使える所: JSON の台本
- 別名: 拳銃、ピストル、銃、鉄砲、短銃、リボルバー、回転式拳銃、シングルアクションアーミー、コルトSAA、gun、handgun、pistol、revolver、Single Action Army
- 向く: 警察や探偵が懐の拳銃を相手に突きつけ、話がつくとしまう事件の場面。床の拳銃を寄って見せる場面
- 向かない: 撃つ場面（火、煙、弾、反動は無い）。代わりになる撃てる銃は無い
- 置き方: `stages/room` で机を無し（値 table を none）にし、持つ人を `floor-middle`、相手を `floor-middle-beside` に立たせる
- 置き方: 懐に入れて始める。懐の間は見えない
- 撮り方: 出す、構える、しまうは二人の膝上で、横から顔と銃が入る。構える人は腰を落とし、銃を顔の高さに上げる
- 撮り方: 床の銃は小さく黒いので、物を狙った接写で撮る
- 時間: 出すのに3秒、しまうのに2.8秒。例の構える拍は3.6秒
- 近い物: 矢を放つ動きがある飛び道具は `props/bow`。拳銃は構えるだけ

| 値 | 姿 |
| --- | --- |
| `like`: `flat` | 平たく四角い形 |
| `like`: `revolver` | 中ほどに角ばった弾倉、細い銃身 |
| `like`: `single-action-army` | 西部劇向け。細い銃身、丸い弾倉、先が広がったくるみ色の握り |

値 `stuff` は色だけで、`steel` は銀色、`brass` は黄土色。`grip` は握りの色で、`porcelain` は白、`dark-plastic` は黒。`long` は長さ（0.15〜0.3 m）。

右腰のホルスターは[西部劇の衣装](../../scripts/people/README.md#西部劇の衣装)から選ぶ。

警部が懐の拳銃を出して男を止め、しまう台本。このまま動く。

```json
{ "format": 2, "title": "追いつめた夜", "seed": 1,
  "stages": {"heya":{"name":"部屋","like":"room","values":{"table":"none","wide":8,"deep":7}}},
  "cast": [
    {"id":"insp","name":"警部","person":{"seed":6,"sex":1,"age":45,"costume":"gaslight.gentleman"}},
    {"id":"thief","name":"男","person":{"seed":7,"sex":1,"age":30,"costume":"gaslight.worker"}}],
  "props": [
    {"id":"gun","name":"拳銃","prop":"pistol"}],
  "scenes": [{ "id": "s1", "title": "追いつめた夜", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at":{"insp":"floor-middle","thief":"floor-middle-beside","gun":"insp"},"are":{"gun":"kept"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"insp","with":"thief","size":"knees"},{"id":"e1-1","do":"use","who":"insp","what":"gun","how":"take-out"}] },
      { "id": "b2", "events": [{"id":"e2-0","do":"shot","on":"insp","with":"thief","size":"knees"},{"id":"e2-1","do":"use","who":"insp","what":"gun","how":"aim","on":"thief"},{"id":"e2-2","do":"say","who":"insp","text":"そこまでだ。動くな。"}] },
      { "id": "b3", "events": [{"id":"e3-0","do":"shot","on":"thief","size":"chest"},{"id":"e3-1","do":"feel","who":"thief","mood":"surprised"},{"id":"e3-2","do":"say","who":"thief","text":"わ、分かった。"}] },
      { "id": "b4", "events": [{"id":"e4-0","do":"shot","on":"insp","with":"thief","size":"knees"},{"id":"e4-1","do":"use","who":"insp","what":"gun","how":"put-away"}] }] }] }
```

- 回る弾倉の形にする: `gun` に `"values": { "like": "revolver" }` を足す。二人の引きでは違いが分かりにくい
- 西部劇の形にする: `gun` に `"values": { "like": "single-action-army" }` を足す

<!-- 確かめた版 2-a16db7 -->
