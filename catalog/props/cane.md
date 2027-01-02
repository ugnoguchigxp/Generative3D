# 片手で立てて持つ、歩くための杖

長さ約1 mの木の杖。片手で握ると、足のわきに縦に立つ。初めは先がくるりと曲がった杖で、値で、まっすぐな杖か木の枝の杖にもなる。平塗りの簡素な絵柄。

- 使える所: JSON の台本
- 別名: 杖、つえ、ステッキ、歩行杖、山道の杖、旅の杖、金剛杖、cane、walking stick、hiking staff
- 向く: 老人や旅人が杖を手に歩く、立ち止まって話す場面
- 向かない: 杖に体を預ける、一歩ごとに地面を突く、先で指す動き。杖は手と一緒に動くだけ
- 置き方: 初めから人に持たせる。山道は `stages/mountain-trail` の `trail-start` から `trail-middle` へ歩く
- 撮り方: 全身の寄りで、握りから先まで入る。胸までの寄りでは上の端だけになる
- 近い物: 両手で運ぶ棒と、床に落ちた棒は `props/staff`

| 値 `like` | 姿 |
| --- | --- |
| `crook` | 先がくるりと曲がった杖（初めの値） |
| `pole` | まっすぐな杖。長さ1.3 mほどで、旅の杖に見える |
| `branch` | 少し曲がり、小枝の付け根が出た枝の杖 |

山道を、老人が杖を手に歩いてくる台本。このまま動く。

```json
{ "format": 2, "title": "杖の老人", "seed": 1,
  "cast": [{"id": "old", "name": "老人", "person": {"seed": 3, "sex": 1, "age": 75, "wear": {"over": "none", "slung": "none"}}}],
  "props": [{"id": "stick", "name": "杖", "prop": "cane", "values": {}}],
  "scenes": [{ "id": "s1", "title": "山道", "stage": "mountain-trail", "time": "day", "seen": "as-film",
    "begins": {"at": {"old": "trail-start", "stick": "old"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "old", "size": "whole"},
        {"id": "e2", "do": "say", "who": "old", "text": "さて、もうひと歩きじゃ。"} ] },
      { "id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "old", "size": "whole", "from": "side"},
        {"id": "e4", "do": "walk", "who": "old", "to": "trail-middle", "pace": "slow"} ] } ] }] }
```

- まっすぐな旅の杖にする: `stick` の `values` を `{ "like": "pole", "long": 1.3 }` にする

<!-- 確かめた版 1-4638dc -->
