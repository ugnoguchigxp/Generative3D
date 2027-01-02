# アポロンが両手で抱える七弦の竪琴

丸い木の胴から金縁の腕が左右に伸び、横木との継ぎ目に青い石が付く。淡い弦が駒を越えて糸巻きへ扇状に広がる。高さ約64 cmのギリシャ神話の舞台用の楽器。

- 使える所: JSON の台本
- 別名: 竪琴、たてごと、リラ、リュラ、七弦、アポロンの竪琴、アポロンの七弦の竪琴、アポロンのリラ、ギリシャ神話、古代ギリシャの楽器、弦楽器、ライアー、lyre、lyra、Apollo
- 向く: アポロンが竪琴を拾い、両手で支えて弦の面を見せる場面
- 向かない: 指で弦をはじく演奏や発音。棹が一本で上端が折れ曲がる平安の楽琵琶には `props/biwa` を使う
- 置き方: `stages/stone-town` の `centre` に人と竪琴を置く。抱えると胴の両脇に手が添う
- 撮り方: 拾うときは全身、抱えたら膝までの寄りで横木と胴が入る。横からは弦が重なる
- 弦数: `strings` は5〜10の整数。標準は7本で、弦と一緒に糸巻きの数と間隔が変わる

長衣のアポロンが竪琴を拾って抱える台本。

```json
{ "format": 2, "title": "アポロンの七弦の竪琴", "seed": 1,
  "cast": [{ "id": "ann", "name": "アポロン", "person": { "seed": 1, "sex": 1, "age": 24, "costume": "greekMyth.apolloLyrist" } }],
  "props": [{ "id": "it", "name": "七弦の竪琴", "prop": "lyre" }],
  "scenes": [{ "id": "s1", "title": "アポロンの七弦の竪琴", "stage": "stone-town", "time": "day", "seen": "as-film", "begins": { "at": { "ann": "centre", "it": "centre" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "ann", "with": "it", "size": "whole" }, { "id": "e2", "do": "pickUp", "who": "ann", "what": "it" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "ann", "size": "knees" }, { "id": "e4", "do": "wait", "long": "long" }] }] }] }
```

<!-- 確かめた版 1-e579d9 -->
