# バロックの宮廷服、ロココのドレスと帝政期の軍服

高く結った髪と、腰から左右に膨らむドレス。宮廷人は長い巻き毛に金の縁取りの上着、士官は横に長い二角帽に金の肩章を合わせる。バロック後期から19世紀初めのヨーロッパとアメリカの装いを、舞台で見分けやすい形と色にまとめた。

- 使える所: JSON の台本
- 別名: バロック、ロココ、18世紀、宮廷衣装、パニエ、ジュストコール、ジレ、クラバット、かつら、膝丈のズボン、絹靴下、礼服、軍装、大陸軍、アメリカ独立戦争、マリー・アントワネット、モーツァルト、ナポレオン、ボナパルト、小さな伍長、砲兵士官、イタリア遠征、ロディの戦い、皇帝、戴冠式、月桂冠、赤いマント、ジョージ・ワシントン、ゲーテ、ルソー、Baroque、Rococo、bicorne、coronation
- 向く: 貴婦人が広場に立つ場面。宮廷人の襟元と金の縁取りを見せる場面。士官が二角帽をかぶって立つ場面
- 向かない: 大勢の兵士が列を作って向き合う遠景には `props/ranks` を使う
- 置き方: `stages/stone-town` の `centre` に演者を一人立たせる
- 撮り方: 広場で `from` を省き、全身で撮ると結い髪から裾まで入る。胸まで寄ると襟や肩章は大きく映るが、結い髪と二角帽の上が切れる
- 選び方: `costume` は衣装と髪型の指定。本人の顔も使うときは[人物台帳から名前で選ぶ](../../../scripts/people/README.md#バロックから帝政期の衣装)

| 値 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `baroque.lady` | ロココの貴婦人 | 宮廷の貴族、貴婦人、court lady | 高く結った髪に真珠の首飾り、胸にリボン、両脇へ広がる淡い色のドレス |
| `baroque.courtier` | バロックの宮廷人 | 廷臣、courtier | 肩を覆う長い巻き毛、金の飾りが続く膝丈の上着、白い靴下 |
| `baroque.gentleman` | 18世紀の紳士 | 紳士、gentleman | 後ろで束ねた髪、白い首布、前裾を切り上げた上着と膝丈のズボン |
| `baroque.officer` | 帝政期の士官 | 将校、officer | 黒い二角帽に金の肩章、胸に勲章、黒い長靴 |
| `baroque.marieAntoinette` | マリー・アントワネットの宮廷ドレス | フランス王妃、Marie Antoinette | 金髪を高く結い、顔の両脇に巻き毛。水色のドレスの前と裾に白い飾り |
| `baroque.mozart` | モーツァルトの赤い宮廷服 | 作曲家、Mozart | 耳の上に短い銀の巻き毛。赤い上着の前に金の葉模様、内側に淡いジレ |
| `baroque.napoleon` | ナポレオンの二角帽と軍服 | ナポレオン・ボナパルト、Napoleon Bonaparte | 黒い二角帽、紺の軍服に赤い袖口、白いズボンに長靴 |
| `baroque.napoleonArtillery` | ナポレオンの砲兵士官服 | 青年ボナパルト、artillery officer | 後ろで束ねた髪。青い上下に赤い縁取りと袖口、黒い長靴 |
| `baroque.napoleonItaly` | 「小さな伍長」と呼ばれたイタリア遠征の将軍服 | ロディの戦い、Le Petit Caporal | 襟まで伸びた髪。紺の上着に金の刺繍、腰に赤い線の入った白い帯 |
| `baroque.napoleonCoronation` | ナポレオンの戴冠式の礼装 | フランス皇帝、coronation robes | 金の月桂冠と白い長衣。深紅のマントに白い毛皮の襟と金の蜜蜂模様 |
| `baroque.washington` | ワシントンの大統領礼服 | ジョージ・ワシントン、George Washington | 後ろに束ねた白髪。黒い上着と膝丈のズボンに白い首布と靴下 |
| `baroque.washingtonGeneral` | ワシントンの総司令官の軍服 | 大陸軍総司令官、General Washington | 紺の軍服に金の肩章、黄みのあるジレと袖口、黒い長靴 |
| `baroque.goethe` | 晩年のゲーテの礼服 | 詩人、Goethe | 銀髪を後ろへ流し、暗い色の上着に長ズボン |
| `baroque.rousseau` | ルソーの茶色の上着 | ジャン＝ジャック・ルソー、Rousseau | 耳を覆う銀の巻き毛、茶の上着に黄土色のジレと白い首布 |

広場に立つ宮廷人を全身と胸元の二つの寄りで見る。このまま動く。


```json
{ "format": 2, "title": "見本", "seed": 1,
  "cast": [{ "id": "actor", "name": "演者", "person": { "seed": 1, "costume": "baroque.courtier" } }],
  "props": [],
  "scenes": [{ "id": "s1", "title": "s1", "stage": "stone-town", "time": "day", "seen": "as-film", "begins": { "at": { "actor": "centre" } },
    "beats": [
      { "id": "s1b0", "events": [{ "id": "s1b0e0", "do": "shot", "on": "actor", "size": "whole" }, { "id": "s1b0e1", "do": "wait", "long": "long" }] },
      { "id": "s1b1", "events": [{ "id": "s1b1e0", "do": "shot", "on": "actor", "size": "chest" }, { "id": "s1b1e1", "do": "wait", "long": "long" }] }] }] }
```

<!-- 確かめた版 be4218 -->
