# のぞく管（片目に当ててのぞく、葦のまっすぐな筒）

節の線がある黄土色の細い管。長さ約34 cmで、片手で持ち、片目に当ててのぞく。簡素な絵柄。
元は11世紀のイブン・アル・ハイサムの『光学の書』にある、管をのぞく実験を見せる話の道具。見た目は作り物。

- 使える所: JSON の台本
- 別名: 管、くだ、筒、のぞき筒、葦の管、竹筒、まっすぐな管、のぞき穴の筒、光の実験の道具、tube、pipe、reed、sighting tube
- 向く: 学者が管をのぞき、まっすぐ先だけが見えることを話す場面
- 向かない: レンズで遠くや小さい物を大きく見る場面（ただの管で、のぞいた先の絵は出ない）
- 置き方: 初めから人に持たせる。`stages/stone-town`（値 `town` を `adobe`）の `centre` で、土壁を背に映る
- 撮り方: のぞく間は、胸までの寄りか、横（`side`）からの顔の寄りで、顔と管が入る。横からは管の長さが分かる
- 時間: のぞく姿勢は、同じ組の台詞が終わるまで。終わると手を下ろして持つ
- 近い物: 台に載せたレンズ付きの望遠鏡は `props/telescope`

学者が管をのぞいて話す。このまま動く。

```json
{ "format": 2, "title": "まっすぐな管", "seed": 1,
  "stages": {"court": {"name": "土壁の中庭", "like": "stone-town", "values": {"town": "adobe", "floor": "earth", "gaps": 0.5, "trees": "none", "centre": "none", "lamps": "none", "benches": 0, "bins": 0, "planters": 0, "tables": 0, "bollards": 0, "bench": "none", "beyond": "none", "border": "wall"}}},
  "cast": [{"id": "man", "name": "学者", "person": {"seed": 9650, "sex": 1, "age": 58, "costume": "ancient.teacher"}}],
  "props": [{"id": "tube", "name": "管", "prop": "sighttube"}],
  "scenes": [{ "id": "s1", "title": "まっすぐな管", "stage": "court", "time": "day", "seen": "as-film", "begins": {"at": {"man": "centre", "tube": "man"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "man", "size": "knees"}, {"id": "e2", "do": "say", "who": "man", "text": "まっすぐな管を、のぞいてみよう。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "man", "size": "chest"}, {"id": "e4", "do": "use", "who": "man", "what": "tube", "how": "peep"}, {"id": "e5", "do": "say", "who": "man", "text": "見えるのは、管の先の、まっすぐな所だけ。"}]},
      {"id": "b3", "events": [{"id": "e6", "do": "shot", "on": "man", "size": "close", "from": "side"}, {"id": "e7", "do": "use", "who": "man", "what": "tube", "how": "peep"}, {"id": "e8", "do": "say", "who": "man", "text": "横にある物は、何も見えないんだ。"}]} ] }] }
```

<!-- 確かめた版 1-3b68a5 -->
