# 丸い大きなチーズが並ぶ棚（雪の積もった屋根付き）

雪をかぶった三角屋根の下に板が3段あり、丸く平たい大きな黄色いチーズが4個ずつ、12個並ぶ。
上の段の右端の1個は切ってあり、穴の開いた断面が見える。高さ1.9 m、幅2.16 mで、面の平らな簡素な絵柄。何も動かない。

- 使える所: JSON の台本
- 別名: チーズの棚、チーズ、熟成棚、熟成庫、チーズ工場、チーズ蔵、乳製品、食べ物、貯蔵庫、食料庫、雪の村、酪農、特産品、cheese、cheese rack、dairy
- 向く: チーズ作りの村で棚を映してから、そばに立つ人が指さして話す場面。19世紀ロシアの化学者が、チーズ工場を調べる旅に出たという話の場面
- 向かない: チーズを手に取る、切り分ける場面（持てず、切る動きも無い）
- 置き方: `stages/log-yard` で、棚は `left`、人は `right`。向きを指定せずに置くと、丸太の家を背にチーズの並ぶ側が映る
- 撮り方: 全身と膝までの寄りで棚の全部が入る。胸までの寄りは屋根が切れ、接写はチーズ2個だけになる
- 近い物: チーズのダニを大きく見せる模型は `props/cheesemite`

村の棚を見て、人がチーズの数を話す台本。このまま動く。

```json
{ "format": 2, "title": "村のチーズ棚", "seed": 1,
  "cast": [{"id": "ivan", "name": "イワン", "person": {"seed": 18340, "sex": 1, "age": 40, "hair": {"hat": "none"}, "wear": {"top": "shirtVest", "over": "longCoat", "overColour": "#3f4a5c", "bottom": "straight", "shoes": "leather", "slung": "none", "waist": "none"}, "look": {"beard": "longFull"}}}], "props": [{"id": "cheeses", "name": "チーズの棚", "prop": "cheeseshelf"}],
  "scenes": [{"id": "s1", "title": "村のチーズ棚", "stage": "log-yard", "time": "day", "seen": "as-film", "begins": {"at": {"cheeses": "left", "ivan": "right"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "cheeses", "size": "chest"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ivan", "size": "whole", "with": "cheeses"}, {"id": "e4", "do": "look", "who": "ivan", "at": "cheeses"}, {"id": "e5", "do": "gesture", "who": "ivan", "how": "point", "to": "cheeses"}, {"id": "e6", "do": "say", "who": "ivan", "text": "チーズは、十二個。一つは、もう切ってあります。"}]},
      {"id": "b3", "events": [{"id": "e7", "do": "shot", "on": "cheeses", "size": "chest"}, {"id": "e8", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-32d985 -->
