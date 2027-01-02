# グングニル（Gungnir）をオーディンに持たせる

北欧神話のオーディンの槍。青銀の刃の中央に金の稜線が走り、根元には金で縁取った一つの眼と、左右に広がる翼がある。裏側からも眼が見える。隻眼と双翼は、このモデルのために描いた意匠。

## 台本での指定

[槍のカタログ](../catalog/props/spear.md)で選べる穂先の一つ。小道具の種類は `spear`、穂先は `"blade": "gungnir"`。下の例では小道具の ID も `gungnir` とした。`blade` を省くと、ID や表示名にかかわらず通常の葉形の槍になる。

下の台本では `long` で全長を **2.2 m** に指定し、石突きから88 cmの位置を握る。全長を1.6〜2.4 mの範囲で変えても翼幅は20 cmで、握りは石突きから全長の4割の位置にある。藍黒の柄と金帯を含む配色は固定で、`wood` と `metal` は省ける。

## 旅装のオーディンが槍を構える台本

最初の拍では、槍の置き場を持ち主の ID にして、立てた槍を正面から撮る。次の拍からは横に回り、槍を構えてから振り下ろす。槍を立て直すところまで穂先を画面に入れるため、3拍とも引きで撮る。

```json
{
  "format": 2, "title": "オーディンの槍", "seed": 3,
  "stages": {
    "field": {"name": "広場", "like": "stone-town", "values": {
      "town": "none", "centre": "none", "floor": "earth", "lamps": "none",
      "benches": 0, "bins": 0, "planters": 0, "tables": 0
    }}
  },
  "cast": [
    {"id": "odin", "name": "オーディン", "person": {
      "seed": 334153476, "age": 68, "sex": 1, "costume": "asgard.wanderer",
      "hair": {"kind": "longWaves"}, "look": {"hair": "white", "beard": "longFull"}
    }}
  ],
  "props": [
    {"id": "gungnir", "name": "グングニル", "prop": "spear",
      "values": {"blade": "gungnir", "long": 2.2}}
  ],
  "scenes": [{
    "id": "s1", "title": "槍を構える", "stage": "field", "time": "day", "seen": "as-film",
    "begins": {"at": {"odin": "centre", "gungnir": "odin"}},
    "beats": [
      {"id": "b1", "events": [
        {"id": "e1", "do": "shot", "on": "odin", "with": "gungnir", "size": "far"},
        {"id": "e2", "do": "wait", "long": "long"}
      ]},
      {"id": "b2", "events": [
        {"id": "e3", "do": "shot", "on": "odin", "from": "side", "size": "far"},
        {"id": "e4", "do": "use", "who": "odin", "what": "gungnir", "how": "ready"}
      ]},
      {"id": "b3", "events": [
        {"id": "e5", "do": "shot", "on": "odin", "from": "side", "size": "far"},
        {"id": "e6", "do": "use", "who": "odin", "what": "gungnir", "how": "slash"}
      ]}
    ]
  }]
}
```

**穂先の眼と翼を大きく見せるには**、構えの場面の `e3` で `size` を `whole` に変える。構えている間は両端が入り、槍を立て直すと先端が画面の上に切れる。

`ready` は構え、`slash` は斬り下ろし。槍を突く、投げる、飛ばす動きは含まない。穂先の眼や金の線は造形の一部で、発光しない。

[オーディンの人物台帳](../catalog/people/odin.json) · [旅装・正装・戦装束](../catalog/people/worlds/asgard.md) · [北欧神話の小道具一覧](norse-props.md)
