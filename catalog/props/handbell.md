# 手で持つ小さな鐘（真鍮の鐘と木の柄）

真鍮色の鐘に、濃い茶の木の柄が立つ。高さは17 cm。平らな陰影の簡素な絵柄。

- 使える所: JSON の台本
- 別名: 鐘、ベル、小さな鐘、手鐘、手持ちの鐘、ハンドベル、呼び鈴、鈴、合図の鐘、司祭の鐘、真鍮の鐘、handbell、hand bell、brass bell、bell
- 向く: 鐘の係が鐘を持って来て机に置く場面。病棟や教会で、置かれた鐘を大きく見せる画
- 向かない: 鐘を振って鳴らす場面（できるのは持つことと置くことだけ）
- 置き方: `stages/room`（`style` western、幅11、奥行き8.4、高さ3.8）で、人は `behind-table`、鐘は人に持たせて `table-middle` に置く
- 撮り方: 机の上の鐘は接写で大きく映る。人は片手で柄を握って腰の横に提げるので、鐘の形は手の下に見える
- 近い物: 名に鐘が付く文字盤のある時計は `props/yearclock`

鐘の係が持っていた鐘を机に置く台本。

```json
{ "format": 2, "title": "鐘を机に置く", "seed": 1,
  "stages": {"ward": {"name": "第一病棟", "like": "room", "values": {"style": "western", "lamp": "candles", "window": "grid", "outside": "yard", "wide": 11, "deep": 8.4, "high": 3.8, "windows": 3, "windowHigh": 1.8, "wallStuff": "white-wall", "dado": "sage-wall", "dadoHigh": 1.2, "floorStuff": "dark-floor", "lamps": 2}}},
  "cast": [{"id": "bearer", "name": "鐘の係", "person": {"seed": 1829, "sex": 1, "age": 20, "costume": "work.priest", "blend": "northEuropean"}}],
  "props": [{"id": "bell", "name": "小さな鐘", "prop": "handbell"}],
  "scenes": [{ "id": "s1", "title": "鐘を机に置く", "stage": "ward", "time": "day", "seen": "as-film",
    "begins": {"at": {"bearer": "behind-table", "bell": "bearer"}},
    "beats": [
      {"id": "b1", "events": [{"id": "e1", "do": "shot", "on": "bearer", "size": "whole"}, {"id": "e2", "do": "say", "who": "bearer", "text": "鐘は、ここに置きます。"}]},
      {"id": "b2", "events": [{"id": "e3", "do": "shot", "on": "bearer", "size": "whole"}, {"id": "e4", "do": "putDown", "who": "bearer", "what": "bell", "at": "table-middle"}]},
      {"id": "b3", "events": [{"id": "e5", "do": "shot", "on": "bell", "size": "close"}, {"id": "e6", "do": "wait", "long": "long"}]} ] }] }
```

<!-- 確かめた版 2-15ce6d -->
