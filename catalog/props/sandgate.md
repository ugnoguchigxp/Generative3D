# 砂にうまった岩の神殿の入口（王の像4体が並ぶ、アブ・シンベル風）

岩山を彫った砂色の正面に、高い冠の王の座像が4体並び、中央に暗い小さな入口がある。像の足もとは砂の山にうまっている。
幅約8.6 m・高さ約5.3 m。エジプトのアブ・シンベル神殿をもとに、本物より小さくした、簡素な絵柄の作り物。

- 使える所: JSON の台本
- 別名: 神殿、岩窟神殿、遺跡、古代エジプト、アブ・シンベル、ファラオの像、王の石像、砂漠の遺跡、埋もれた入口、発掘、探検、Abu Simbel、temple、ruins
- 向く: 旅人が砂の道を歩いてきて、砂にうまった神殿を見つける場面。入口の暗いすきまに寄る画
- 向かない: 入口から中へ入る場面（通れない）
- 置き方: `stages/sand-road` の `off-the-road` に置き、人は `road-start` から `road-middle` へ歩かせる
- 撮り方: 神殿を狙う引きで正面の全体が入る。膝までの寄りは入口と像の胴で、像の頭は切れる
- 注意: 神殿を狙う接写は、平らな壁しか写らない
- 近い物: 王の名の輪が並ぶ室内向けの壁は `props/templewall`

砂の道を歩いてきた人が、埋もれた入口を見つける台本。このまま動く。

```json
{ "format": 2, "title": "砂の神殿", "seed": 1,
  "cast": [{"id": "ann", "name": "旅人", "person": {"seed": 1790, "sex": 1, "age": 35, "costume": "gaslight.gentleman"}}],
  "props": [{"id": "it", "name": "神殿の入口", "prop": "sandgate"}],
  "scenes": [{ "id": "s1", "title": "砂の神殿", "stage": "sand-road", "time": "day", "seen": "as-film",
    "begins": {"at": {"ann": "road-start", "it": "off-the-road"}, "faces": {"ann": "road-middle"}},
    "beats": [
      { "id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "ann", "size": "whole", "from": "back", "with": "it"},
        {"id": "e2", "do": "walk", "who": "ann", "to": "road-middle"},
        {"id": "e3", "do": "narrate", "text": "岩をほって作った、大きな神殿です。"} ] },
      { "id": "b2", "events": [
        {"id": "e4", "do": "shot", "on": "it", "size": "far"},
        {"id": "e5", "do": "wait", "long": "long"} ] },
      { "id": "b3", "events": [
        {"id": "e6", "do": "shot", "on": "it", "size": "knees"},
        {"id": "e7", "do": "look", "who": "ann", "at": "it"},
        {"id": "e8", "do": "narrate", "text": "開いていたのは、小さなすきまだけ。"} ] } ] }] }
```

<!-- 確かめた版 1-222b4c -->
