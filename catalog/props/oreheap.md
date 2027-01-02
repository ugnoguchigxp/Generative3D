# 二箱の鉱石と、小皿の一つぶ（石の山と取れた量の比べ）

木の台に、こげ茶色に橙がかった面のあるごつごつした石を盛った木箱が2つ載る。手前の小さな台には白い皿があり、中に小さな粒が1つ。
台の幅1.7 m、箱の石まで高さ約0.9 m。19世紀のフランスで、52 kgの亜鉛の鉱石から新しい金属を探した話の小道具。何も動かない。

- 使える所: JSON の台本
- 別名: 鉱石、石の山、木箱の石、原料、亜鉛の鉱石、閃亜鉛鉱、鉱物、岩石、資源、鉱山の石、採れた石、ガリウム、元素の発見、実験室の材料、ore、blende、mineral、rocks
- 向く: 化学者が、たくさんの鉱石を前に、これを全部調べると話す場面。大量の原料から、ほんの一つぶしか取れないことを見せる画
- 向かない: 石を手に取って調べる場面（持てない）。両手で石を運ぶ場面は `props/fieldstone`
- 置き方: `stages/room`（`style` は western、幅12 m、奥行き10 m、高さ4 m、机を無し）の `behind-the-middle`。向きを指定せずに撮ると皿が手前に来る
- 撮り方: 膝までの寄りで箱と皿が両方入る。接写は箱と箱の間の台だけになる
- 近い物: 鉱石に火花を飛ばして分光器で調べる板は `props/orescope`

実験室で、人が鉱石の箱を指さして話す台本。このまま動く。

```json
{ "format": 2, "title": "五十二キロの石", "seed": 1, "stages": {"lab": {"name": "実験室", "like": "room", "values": {"style": "western", "wide": 12, "deep": 10, "high": 4, "table": "none"}}},
  "cast": [{"id": "paul", "name": "ポール", "person": {"seed": 1838, "sex": 1, "age": 40, "hair": {"kind": "sidePart", "hat": "none"}, "wear": {"top": "shirtVest", "over": "none", "overColour": "#3f4a5c", "bottom": "straight", "shoes": "leather", "slung": "none", "waist": "bibApron"}, "look": {"beard": "bigMoustache"}}}], "props": [{"id": "ore", "name": "鉱石の箱", "prop": "oreheap"}],
  "scenes": [{"id": "s1", "title": "五十二キロの石", "stage": "lab", "time": "day", "seen": "as-film", "begins": {"at": {"ore": "behind-the-middle", "paul": "by-the-window"}}, "beats": [{"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "ore", "size": "knees"}, {"id": "e2", "do": "wait", "long": "long"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "paul", "size": "whole", "with": "ore"}, {"id": "e4", "do": "look", "who": "paul", "at": "ore"}, {"id": "e5", "do": "gesture", "who": "paul", "how": "point", "to": "ore"}, {"id": "e6", "do": "say", "who": "paul", "text": "この石を、全部調べます。"}]},
      {"id": "b3", "events": [{"id": "e7", "do": "shot", "on": "ore", "size": "knees"}, {"id": "e8", "do": "wait", "long": "long"}]}]}]}
```

<!-- 確かめた版 1-f590a9 -->
