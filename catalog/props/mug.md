# 取っ手の付いたカップ（マグカップ・湯のみ）

青緑の釉薬の、筒形のマグカップで、脇に丸い取っ手が付く。高さ約9 cmの手のひら大で、面の平らな簡素な絵柄。
取っ手を無くすと湯のみの姿になる。片手で持ち、口へ運んで飲む、相手へ杯を上げる、やかんから注がれる。

- 使える所: JSON の台本
- 別名: 台所や食堂の器、マグ、マグカップ、コップ、カップ、湯のみ、湯呑み、茶碗、ティーカップ、コーヒーカップ、器、食器、飲み物、mug、cup、teacup
- 向く: 朝食や喫茶で、お茶やコーヒーを一杯飲む場面、やかんから注いで出す場面、注いだカップを上げて乾杯する場面
- 向かない: 汁の鉢や脚の付いた杯を出す場面は `props/table-vessel`
- 置き方: `stages/room` の机（値 table を wood）の `table-middle` か、`stages/kitchen` の `table-corner` に置く。飲む人は机の後ろの `behind-table`
- 撮り方: 机の上と手元は膝までの寄りで人の顔と一緒に見分けられる。飲む所は胸まで。中身は、カップを狙った上からの接写で色が見える
- 撮り方: 持ったまま胸までの寄りで話すと、字幕がカップに重なる。膝までにする
- 中身: 注ぐと液面が見え、値 `drink` で色が変わる（`milk` は白、`coffee` は濃い茶）。初めから入れるには場面の初めの状態を full にする

| 値 `ear` | 姿 |
| --- | --- |
| `round` | 丸い取っ手の付いたマグ |
| `none` | 取っ手の無い筒形の湯のみ |

`high`・`wide`・`belly` は高さ・口の幅・胴の膨らみ。`stuff` は材料で、`porcelain` は白くなる。

机のカップを取って一口飲み、相手に勧める台本。このまま動く。

```json
{ "format": 2, "title": "朝の一杯", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"style": "western", "table": "wood"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}],
  "props": [{"id": "cup", "name": "カップ", "prop": "mug"}],
  "scenes": [{ "id": "s1", "title": "朝の一杯", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "behind-table", "cup": "table-middle", "ben": "behind-table-beside"}, "are": {"cup": "full"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e2", "do": "pickUp", "who": "ann", "what": "cup"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "chest"}, {"id": "e4", "do": "use", "who": "ann", "what": "cup", "how": "drink"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e6", "do": "say", "who": "ann", "text": "あたたかいうちに、どうぞ。"}]},
      {"id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e8", "do": "putDown", "who": "ann", "what": "cup"}]} ] }] }
```

- 湯のみにする: `cup` に `"values": { "ear": "none" }` を足す
- 乾杯にする: `use` の `how` を `toast` にして、`on` に相手を書く

<!-- 確かめた版 2-95f5a4 -->
