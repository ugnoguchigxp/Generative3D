# 回るモーターの仕組みを描いた図（画架に立てた板）

木の画架に立てた四角い板に、二重の丸と、四方のぎざぎざのコイル、まん中の回る向きの矢印が黒い線で描いてある。裏は茶色の板。人の背ほどの高さで、テスラが1888年の講演で図を見せた話で使う作り物。

- 使える所: JSON の台本
- 別名: モーターの図、設計図、仕組みの図、回路の図、コイルの図、回転磁界の図、掲示板、画架の図、発明の図面、図解、発表の図、motor diagram、blueprint、easel
- 向く: 発明した人が講堂で図を指して、回る仕組みを説明する場面
- 向かない: 人が図を持って歩く場面（持てない）
- 置き方: `stages/room`（幅9 m、奥行き6.4 m）の `inside-door` に置き、人は `floor-middle-beside`
- 撮り方: 物を狙った膝までの低い寄りで図の全体が入る。人を添える（`with`）と真横になって図が見えないことがある。接写は線の一部だけ。`stages/stone-square` の `front` は裏が映る
- 近い物: 地面に描いた同じ図は `props/sandsketch`

講堂で図を指して説明する台本。このまま動く。

```json
{ "format": 2, "title": "回る仕組みの図", "seed": 1,
  "stages": {"hall": {"name": "講堂", "like": "room", "values": {"wide": 9, "deep": 6.4, "high": 4, "table": "none"}}},
  "cast": [{"id": "tesla", "name": "テスラ", "person": {"seed": 7080, "sex": 1, "age": 31, "costume": "gaslight.inventor"}}],
  "props": [{"id": "sheet", "name": "図", "prop": "motorsketch"}],
  "scenes": [{"id": "s1", "title": "講堂", "stage": "hall", "time": "day", "begins": {"at": {"sheet": "inside-door", "tesla": "floor-middle-beside"}, "faces": {"tesla": "sheet"}}, "seen": "as-film",
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "sheet", "size": "knees", "height": "low"}, {"id": "e2", "do": "wait", "long": "long"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "tesla", "size": "chest"}, {"id": "e4", "do": "gesture", "who": "tesla", "how": "point", "to": "sheet"}, {"id": "e5", "do": "say", "who": "tesla", "text": "これが、回る仕組みの図です。"}] }] }] }
```

<!-- 確かめた版 1-be0124 -->
