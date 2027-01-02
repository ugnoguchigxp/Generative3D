# 家並みの前に広い石段がある住宅街

踊り場のある幅の広い石段を上ると、淡い赤、黄、緑の板張りの家が並ぶテラスに出る。手前は石板の広場で、植木鉢、ガス灯、丸く茂る街路樹がある。欧米の住宅街を思わせる作り物の景色。

- 使える所: JSON の台本
- 別名: 石段、階段、階段のある町、玄関前の階段、テラス、住宅街、高台の家、坂の町の階段、段の上と下、front steps、porch stairs、stoop
- 向く: 上の段の人が下の人を呼び止め、下の人が上って行く場面
- 向かない: 寺社や城の長い石段（上り切る高さは人の背より低い）。城の石段なら `stages/japanese-castle`
- 置き方: 下の人は `foot`、上の人は `top`、途中で立ち止まるのは `landing`、上りきって隣に並ぶのは `top-beside`
- 人の後ろ: 上の人の寄りは家並みと街灯。下から上る人の胸までの寄りは草地と木立
- 撮り方: 上の人は `at-the-top` でほぼ全身（足元に字幕がかかる）。`landing` で話す顔は、その人への胸までの寄り
- 季節: ふつうは4月。紅葉は、値 `season` を `autumn`、`tree` を `maple`（赤）か `ginkgo`（黄）にする。`winter` で葉が落ちる
- 近い物: 海の見える広場は `stages/seaside-town`


上の段の老人が忘れ物を知らせ、若い人が石段を上って行く台本。このまま動く。

```json
{ "format": 2, "title": "階段の上と下", "seed": 1,
  "cast": [
    {"id": "ann", "name": "アン", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "today.everyday"}},
    {"id": "ben", "name": "ベン", "person": {"seed": 2, "sex": 1, "age": 62, "costume": "today.elder"}} ],
  "props": [],
  "scenes": [{ "id": "s1", "title": "階段の上と下", "stage": "front-steps", "time": "day", "seen": "as-film",
    "begins": { "at": {"ann": "foot", "ben": "top"} },
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "shot": "wide"},
        {"id": "e2", "do": "look", "who": "ben", "at": "ann"},
        {"id": "e3", "do": "look", "who": "ann", "at": "ben"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "shot": "at-the-top"},
        {"id": "e5", "do": "say", "who": "ben", "text": "おーい、忘れ物だよ。"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "shot": "wide"},
        {"id": "e7", "do": "walk", "who": "ann", "to": "landing"} ] },
      { "id": "b4", "events": [
        {"id": "e8", "do": "shot", "on": "ann", "size": "chest"},
        {"id": "e9", "do": "look", "who": "ann", "at": "ben"},
        {"id": "e10", "do": "say", "who": "ann", "text": "今、取りに行きます。"} ] },
      { "id": "b5", "events": [
        {"id": "e11", "do": "shot", "on": "ann", "size": "whole"},
        {"id": "e12", "do": "walk", "who": "ann", "to": "top-beside"} ] },
      { "id": "b6", "events": [
        {"id": "e13", "do": "shot", "shot": "at-the-top"},
        {"id": "e14", "do": "look", "who": "ann", "at": "ben"},
        {"id": "e15", "do": "look", "who": "ben", "at": "ann"},
        {"id": "e16", "do": "say", "who": "ben", "text": "気をつけて行っておいで。"} ] } ] }] }
```

<!-- 確かめた版 2-49d688 -->
