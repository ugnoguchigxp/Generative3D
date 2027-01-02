# 絵の具のパレット（画家が片手に持つ板）

指を通す穴のある、くびれた木の板で、縁に沿って八色の絵の具の固まり、中ほどに青と橙の塗り跡がある。幅約32 cm。
片手で持ち、見せるときは顔の横へ上げて板を起こし、表を相手へ向ける。面の平らな簡素な絵柄。

- 使える所: JSON の台本
- 別名: アトリエの道具、パレット、絵の具板、調色板、絵の具、油絵の道具、画材、画家の道具、色の板、美術、artist palette、paint palette
- 向く: アトリエの画家（artist）が、絵画に使う色を相手に見せる場面、机や床に置いた色の並びを真上から映す場面
- 向かない: 絵の具を混ぜる動き（使い方は見せるだけ）。色が混ざっていく図は `props/mixeddish`。筆を一緒に持つ画（1人が持てるのは1つ）
- 置き方: `stages/room`（値 table を none）の `floor-middle` の人に持たせ、相手は `floor-middle-beside`
- 撮り方: 見せる間は、人を狙った胸までの寄り。板が起きて色が見える。全身や引きでは色が小さな点になる
- 注意: ただ持って立つ間は、裏の木目だけがこちらを向くことがある。色を見せるには、見せる動きをさせる
- 近い物: 絵の具を付けて動かす筆は `props/paintbrush`

| 値 `kind` | 姿 |
| --- | --- |
| `kidney`（初め） | 片側がくびれた形 |
| `oval` | くびれの無い楕円 |

`paint1`〜`paint8` は縁の絵の具、`mix1`〜`mix3` は中ほどの塗り跡の色（none で消える）。`load` を 0 にすると絵の具の無い板、`stuff` を porcelain にすると白い板になる。

相手に聞かれて、パレットの色を見せる台本。このまま動く。

```json
{ "format": 2, "title": "色を見せる", "seed": 1,
  "stages": {"heya": {"name": "部屋", "like": "room", "values": {"style": "western", "table": "none"}}},
  "cast": [{"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 32}}],
  "props": [{"id": "palette", "name": "パレット", "prop": "palette"}],
  "scenes": [{ "id": "s1", "title": "色を見せる", "stage": "heya", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "floor-middle", "palette": "ann", "ben": "floor-middle-beside"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "knees", "with": "ben"}, {"id": "e2", "do": "say", "who": "ben", "text": "どんな色を使うの。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ann", "size": "chest", "height": "high"}, {"id": "e4", "do": "use", "who": "ann", "what": "palette", "how": "show"}, {"id": "e5", "do": "say", "who": "ann", "text": "この八つの色です。"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "ann", "size": "chest", "height": "high"}, {"id": "e7", "do": "use", "who": "ann", "what": "palette", "how": "show"}, {"id": "e8", "do": "say", "who": "ann", "text": "青が、いちばん好きです。"}]} ] }] }
```

<!-- 確かめた版 1-e30a46 -->
