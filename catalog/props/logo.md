# AI やネットのサービスのロゴの置物（台に立つ立体の印）

会社やサービスの印を厚みのある立体にして、小さな木の台に立てた置物。幅は約24 cmで、両手で持てる。
初めは Claude Code の四角い小さな生き物で、値で12の印を選ぶ。今の時代の物で、面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: ロゴ、ロゴマーク、会社のマーク、アイコン、商標、AI、人工知能、アプリ、企業、ChatGPT、OpenAI、Gemini、Claude、Google、グーグル、Microsoft、マイクロソフト、Amazon、アマゾン、Instagram、インスタグラム、logo、brand
- 向く: AI や会社の話で、机に置いた印を指して誰の話かを示す場面。人がロゴを両手で持っていて、相手に渡す場面
- 向かない: ここに無い会社の印や、架空の紋章（印は12種だけ）。社名を字で読ませる画は `props/wordmark`
- 置き方: `stages/room` の `table-middle` に置き、人は `behind-table` と `behind-table-beside`。値 `style` の `office` が合う
- 置き方: 持たせるなら机を無し（値 table を none）にして、`floor-middle` の人の手に持たせて始める。表は持つ人の前を向く
- 撮り方: 物を狙った胸までの寄りで印が大きく映る。人の顔は入らない。二人の膝上の `front` では、机の印と顔が一緒に入る
- 撮り方: 手に持った印は、持つ人の膝上を前から撮る。胸までの寄りでは画面の下に切れ、二人を横から撮ると板の縁しか見えない
- 今の不具合: 人に渡すと、表が受け取った人の側を向く。受け取った人を前から撮ると裏になる。表を見せる人には初めから持たせる
- 注意: 商標は各社の物。その会社や製品を指すときだけ使う。裏や斜め後ろからは、印が左右逆に見える

| 値 `mark` | 姿 |
| --- | --- |
| `claude` | 目が二つある赤茶の四角い生き物（Claude Code） |
| `gemini` | 赤、青、黄、緑の混じる四つ角の星 |
| `grok` | 白い輪を斜めの棒が貫く |
| `openai` | 黒い結び目の輪 |
| `deepseek` | 青いクジラ |
| `qwen` | 三つの青い棒が組んだ形 |
| `muse` | 青い波線 |
| `google` | 四色の G |
| `microsoft` | 赤、緑、青、黄の四つの四角 |
| `amazon` | 黒い a と橙の矢印 |
| `instagram` | 紫から橙の色のカメラの形 |
| `x` | 白い X の字 |

値 `board` を `square` か `round` にすると、後ろに板が付く。値 `foot` を `none` にすると台が無い。`wide` は幅（0.1〜0.44 m）。

事務所の机のロゴを前に、二人が話す台本。このまま動く。

```json
{ "format": 2, "title": "ロゴを選ぶ", "seed": 1,
  "stages": {"heya":{"name":"事務所","like":"room","values":{"style":"office","table":"wood","wide":8,"deep":7}}},
  "cast": [
    {"id":"ann","name":"アン","person":{"seed":1,"sex":0,"age":30,"costume":"today.office"}},
    {"id":"ben","name":"ベン","person":{"seed":2,"sex":1,"age":32,"costume":"today.office"}}],
  "props": [
    {"id":"mark","name":"ロゴ","prop":"logo","values":{"mark":"gemini","board":"square"}}],
  "scenes": [{ "id": "s1", "title": "ロゴを選ぶ", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at":{"ann":"behind-table","ben":"behind-table-beside","mark":"table-middle"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"ann","with":"ben","size":"knees","from":"front"},{"id":"e1-1","do":"say","who":"ann","text":"次の相手は、この会社よ。"},{"id":"e1-2","do":"gesture","who":"ann","how":"point","to":"mark"}] },
      { "id": "b2", "events": [{"id":"e2-0","do":"shot","on":"mark","size":"chest"},{"id":"e2-1","do":"say","who":"ben","text":"これが、その印だね。"}] },
      { "id": "b3", "events": [{"id":"e3-0","do":"shot","on":"ben","size":"chest"},{"id":"e3-1","do":"say","who":"ben","text":"分かった、会ってみよう。"}] }] }] }
```

- 別の印にする: `mark` の `values` の `mark` を `openai` などにする
- 板を外す: `values` から `board` を消す

<!-- 確かめた版 1-707cd5 -->
