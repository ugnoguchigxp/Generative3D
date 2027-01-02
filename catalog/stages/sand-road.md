# 砂丘に囲まれた、家も木も無い砂の道

白っぽい砂の平地が広がり、遠くに砂丘と青い空と雲がある。小石が点々と置かれているが、道の筋は砂の色に紛れて見えない。家も木も水も無い。

- 使える所: JSON の台本
- 別名: 砂漠、砂丘、砂の道、砂の荒野、砂漠の旅、古代の砂漠、隊商の道、キャラバンの道、desert、sand dunes
- 向く: 旅人が砂漠で相手と別れ、ひとり先へ進むのを見送る場面。二人が長い道のりを歩き、立ち止まって話す場面
- 向かない: オアシス、町、草や木のある道。草の平野の道は `stages/plain-road`
- 置き方: `road-start` と `road-start-beside` から出て、`road-middle` と `road-middle-beside` で話す。道の終わりは `road-end`
- 見送り: 見る場所 `after-them` は、残る人の側から、先へ行く人の背中を写す
- 人の後ろ: 砂丘と空だけになり、人の姿がはっきり浮かぶ。どちらが道かは絵からは分かりにくい
- 撮り方: 歩く2人は、片方を横から撮る全身の寄りで両方入った。話す顔は胸までの寄り
- 注意: 道の先から見る引きでは、まっすぐ歩く2人が前後に重なる

旅人と友が砂の道を進み、言葉を交わして、旅人だけが先へ行く台本。このまま動く。

```json
{ "format": 2, "title": "砂の道の別れ", "seed": 1,
  "stages": {"sand": {"name": "砂の道", "like": "sand-road", "values": {"walk": "straight"}}},
  "cast": [{"id": "ann", "name": "旅人", "person": {"seed": 1, "sex": 0, "age": 30, "costume": "ancient.traveller"}},
    {"id": "ben", "name": "友", "person": {"seed": 2, "sex": 1, "age": 40, "costume": "ancient.traveller"}}],
  "props": [],
  "scenes": [{ "id": "s1", "title": "砂の道", "stage": "sand", "time": "day", "seen": "as-film", "begins": {"at": {"ann": "road-start", "ben": "road-start-beside"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ann", "size": "whole", "from": "side"},
        {"id": "e2", "do": "walk", "who": "ann", "to": "road-middle"},
        {"id": "e3", "do": "walk", "who": "ben", "to": "road-middle-beside"}] },
      { "id": "b2", "events": [{"id": "e4", "do": "shot", "on": "ben", "size": "chest"},
        {"id": "e5", "do": "look", "who": "ben", "at": "ann"},
        {"id": "e6", "do": "look", "who": "ann", "at": "ben"},
        {"id": "e7", "do": "say", "who": "ben", "text": "わたしは、ここで待つよ。"}] },
      { "id": "b3", "events": [{"id": "e8", "do": "shot", "on": "ann", "size": "chest"},
        {"id": "e9", "do": "say", "who": "ann", "text": "日が沈む前に戻ります。"}] },
      { "id": "b4", "events": [{"id": "e10", "do": "shot", "shot": "after-them"},
        {"id": "e11", "do": "walk", "who": "ann", "to": "road-end"}] }] }] }
```

<!-- 確かめた版 1-160f3a -->
