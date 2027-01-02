# 木の棒（杖・木の枝・物差し・ビリヤードの棒）

長さ約1 m、太さ約3 cmの濃い茶色の木の棒。淡い平塗りの簡素な絵柄。値で、握りの曲がった杖、小枝の跡がある木の枝、平たい板の物差しになる。

- 使える所: JSON の台本
- 別名: 棒、ぼう、木の枝、枝、物差し、ものさし、定規、指し棒、拾う杖、羊飼いの杖、キュー、道具、staff、stick、pole、crook、branch、ruler、北欧神話のヤドリギ、ヤドリギの枝、宿り木、ミストルティン、バルドル、mistletoe
- 向く: 道に落ちた杖を拾う人が、持ち主の老人に渡す場面、白い実のあるヤドリギを手渡す場面、長い棒を両手で持って運ぶ場面
- 向かない: 杖をついて歩く場面は `props/cane`（こちらは両手で横に持つ）。振る、突く戦いの場面は `props/blade` か `props/spear`
- 置き方: 床に寝かせて置き、持ち主と同じ立ち位置にする。`stages/mud-village` の `centre` や、`stages/room`（机を無し）に置ける
- 撮り方: 床の棒と拾う手は、人を上から前向きの全身で撮ると入る。渡す、持って話すのは、ひざから上の寄り。引きでは細い線になる
- 注意: 物差しに目盛りは無い。長さ `long` は1.2 mまで

| 値 `like` | 姿 |
| --- | --- |
| `pole` | 両端が丸い、まっすぐな棒 |
| `crook` | 先がくるりと曲がった杖 |
| `branch` | 少し曲がり、先が細く、小枝の付け根が出た枝 |
| `mistletoe` | ヤドリギの枝。二股の先に緑の葉が対になり、白い実が付く。短い枝は `long` を0.52、`thick` を0.018にする |
| `rule` | 平たい板の棒。引いて見ると `pole` と区別しにくい |

土の家の村で、羊飼いが落ちていた杖を拾い、老人に渡す台本。

```json
{ "format": 2, "title": "杖を拾って渡す", "seed": 1,
  "stages": {"v": {"name": "村", "like": "mud-village"}},
  "cast": [
    {"id": "ken", "name": "羊飼い", "person": {"seed": 11, "sex": 1, "age": 20, "costume": "ancient.shepherd"}},
    {"id": "old", "name": "老人", "person": {"seed": 12, "sex": 1, "age": 70, "costume": "ancient.citizen"}}],
  "props": [{"id": "staff", "name": "杖", "prop": "staff", "values": {"like": "crook", "long": 1.2, "wood": "oak"}}],
  "scenes": [{ "id": "s1", "title": "杖を拾って渡す", "stage": "v", "time": "day", "seen": "as-film", "begins": {"at": {"ken": "centre", "old": "centre-beside", "staff": "centre"}},
    "beats": [
      { "id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ken", "size": "whole", "height": "above", "from": "front"},
        {"id": "e2", "do": "pickUp", "who": "ken", "what": "staff"}] },
      { "id": "b2", "events": [{"id": "e3", "do": "shot", "on": "ken", "with": "old", "size": "knees"},
        {"id": "e4", "do": "give", "who": "ken", "what": "staff", "to": "old"}] },
      { "id": "b3", "events": [{"id": "e5", "do": "shot", "on": "old", "size": "knees"},
        {"id": "e6", "do": "say", "who": "old", "text": "これは、わしの杖じゃ。ありがとう。"}] },
      { "id": "b4", "events": [{"id": "e7", "do": "shot", "on": "ken", "size": "chest"},
        {"id": "e8", "do": "say", "who": "ken", "text": "道に落ちていました。"}] }] }] }
```

- 握りの無いまっすぐな杖にする: `values` の `like` を `"pole"` にする

<!-- 確かめた版 1-242010 -->
