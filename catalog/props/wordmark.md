# 立体の文字の看板（英数字の社名・題・値段・年号を読ませる）

英字や数字を厚みのある立体にした置物。初めは黒い縁の白い字で、細い支えで濃い茶の木の台に立つ。
幅は44 cmまでで、両手で持てる。長い言葉は全体が小さくなる。今の時代の店や事務所に合う簡素な絵柄。

- 使える所: JSON の台本
- 別名: 立体文字、文字、看板、表札、ネームプレート、名札、値札、題字、タイトル、名前、番号、年号、sign、lettering、title、price tag
- 向く: 開店の知らせや価格の札を、店の人が両手で持って見せ、足元に置く場面。社名や年号を床や机に据えて読ませる場面
- 向かない: 日本語の字（書けるのは英数字と記号）。日本語の文は黒板 `props/board`、漢字の題は `props/titlepiece`
- 置き方: `stages/room` で机を無し（値 table を none）にし、人に持たせて始めるか、`floor-middle` に置く
- 置き方: 持っている間と、自分で拾った後は、表が持つ人の前を向く。机に置くなら `table-middle`、人は `behind-table`
- 撮り方: 持つ人を狙った膝上の `front` で、字と顔が一緒に読める。床の物を狙った接写は、向きを指定しないと少し斜めで読める
- 撮り方: 向き（`from`）を書かずに字を狙うと、机でも広場でも正面から読める
- 今の不具合: 人に渡すと、表が受け取った人の側を向き、前から撮ると黒い裏になる。見せる人には初めから持たせる
- 注意: 値 `words` を書かないと「Opus 5.6」になる。裏は黒く、字が左右逆になる

| 値 | 姿 |
| --- | --- |
| `words` | 書く字（英数字と記号）。`\n` で行を分ける |
| `font` | 12書体。`script` は続け字、`pixel` は四角い点、`gothic` は古い本の字 |
| `on` | `block` は木の台、`board` は角の丸い板、`pill` は両端の丸い板 |
| `curve` | `90` で字が上へ弧に並ぶ |

色と材料は値 `stuff`（`gold` は金色、`sign-yellow` は黄色）。`outline` を `none` にすると黒い縁が無い。
値 `edges` は字の角の丸め方（差は小さい）、`align` は行の寄せ方。`sides`、`outlineStuff`、`support` は側面、縁、台の材料の色だけ。

店の人が値札を持って見せ、足元に置く台本。このまま動く。

```json
{ "format": 2, "title": "半額の日", "seed": 1,
  "stages": {"heya":{"name":"部屋","like":"room","values":{"table":"none","wide":8,"deep":7}}},
  "cast": [
    {"id":"ann","name":"アン","person":{"seed":1,"sex":0,"age":30,"costume":"today.everyday"}}],
  "props": [
    {"id":"sign","name":"値札","prop":"wordmark","values":{"words":"SALE 50%","stuff":"sign-yellow"}}],
  "scenes": [{ "id": "s1", "title": "半額の日", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at":{"ann":"floor-middle","sign":"ann"}},
    "beats": [
      { "id": "b1", "events": [{"id":"e1-0","do":"shot","on":"ann","size":"knees","from":"front"},{"id":"e1-1","do":"say","who":"ann","text":"今日は全部、半額です。"}] },
      { "id": "b2", "events": [{"id":"e2-0","do":"shot","on":"ann","with":"sign","size":"whole","from":"front"},{"id":"e2-1","do":"putDown","who":"ann","what":"sign"}] },
      { "id": "b3", "events": [{"id":"e3-0","do":"shot","on":"ann","size":"chest"},{"id":"e3-1","do":"say","who":"ann","text":"お早めにどうぞ。"}] }] }] }
```

- 字を変える: `sign` の `values` の `words` を書き替え、台詞も字に合わせる
- 板付きにする: `values` に `"on": "board"` を足す

<!-- 確かめた版 2-08567b -->
