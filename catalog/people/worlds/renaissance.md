# イタリア・ルネサンスの画家と工房の衣装・髪型

15世紀末から16世紀のイタリアが舞台。編み上げの上衣やドレスは袖がふくらみ、切れ目から白い布がのぞく。肖像画を手がかりに、服の色や袖の模様は創作した。

- 使える所: JSON の台本
- 別名: ルネッサンス、フィレンツェ、画家の衣装、ダビンチの白ひげ、ミケランジェロの外衣、ラファエロの平帽、ボッティチェリの巻き毛、彫刻家、工房の職人、工房の作業着、ファルセット、ガムッラ、ルッコ、平帽、ベレッタ、巻き毛、Italian Renaissance
- 向く: 工房の職人が広場で注文主を待つ場面。胸当てのある前掛けを着けた徒弟が広場に立つ場面
- 向かない: 衣装だけで画家の顔までそろえること。同じ顔で着替えるときは[人物台帳](../../../scripts/people/README.md#ルネサンスの衣装)から画家を選び、「工房の作業着」に替える
- 着替え: 「著名人プロフィール」で「工房の作業着」を検索すると、ダ・ヴィンチ、ミケランジェロ、ラファエロ、ボッティチェリの4人が並ぶ。「衣装」で通常の衣装と前掛け姿を切り替える
- 置き方: 例では石畳の広場 `stages/stone-town` の `centre` に一人立たせる
- 撮り方: 広場で前掛けの丈と靴を見せるには全身。胸まで寄ると前掛けの裾は切れ、襟元と胸の編み上げがよく見える
- 近い物: 王冠をかぶった王には `medieval.king`。平帽をかぶって工房に絵を頼む町の有力者には `renaissance.patron`

| 値 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `renaissance.townsfolk` | ルネサンスの町の人 | 市民、町人、townsfolk | 細い脚衣に上衣、または足首までのドレス |
| `renaissance.workshop` | ルネサンスの工房の作業着 | 親方、腰前掛け、artisan | 腰からポケット付きの短い前掛けを下げる |
| `renaissance.apprentice` | ルネサンスの工房の徒弟 | 弟子、見習い、apprentice | 肩からひもを掛けて胸まで覆う前掛け |
| `renaissance.patron` | ルネサンスの注文主 | パトロン、支援者、patron | 広袖の外衣と平帽、または裾を縁取ったドレス |
| `renaissance.leonardo` | ルネサンスのレオナルド・ダ・ヴィンチ | ダビンチ、ダ・ビンチ、Leonardo da Vinci | 銀の長髪と胸まで垂れる白ひげ、金茶の縁の濃い茶の外衣 |
| `renaissance.michelangelo` | ルネサンスのミケランジェロ | ブオナローティ、Michelangelo | 短い巻き毛と濃いひげ、赤茶の広袖の外衣 |
| `renaissance.raphael` | ルネサンスのラファエロ | サンティ、ラファエル、Raffaello、Raphael | 黒い平帽と襟足までの髪、白い襟元の黒い長衣 |
| `renaissance.botticelli` | ルネサンスのボッティチェリ | ボッティチェッリ、サンドロ、Sandro Botticelli | 耳を覆う金茶の巻き毛、黄土色の肩掛けと赤茶の上衣 |

工房の職人が広場で待つ。このまま動く。

```json
{ "format": 2, "title": "広場で待つ職人", "seed": 1,
  "cast": [{ "id": "artisan", "name": "職人", "person": { "seed": 5, "costume": "renaissance.workshop" } }],
  "props": [],
  "scenes": [{ "id": "s1", "title": "s1", "stage": "stone-town", "time": "day", "seen": "as-film", "begins": { "at": { "artisan": "centre" } },
    "beats": [
      { "id": "s1b0", "events": [{ "id": "s1b0e0", "do": "shot", "on": "artisan", "size": "whole" }, { "id": "s1b0e1", "do": "wait", "long": "long" }] },
      { "id": "s1b1", "events": [{ "id": "s1b1e0", "do": "shot", "on": "artisan", "size": "chest" }, { "id": "s1b1e1", "do": "wait", "long": "long" }] }] }] }
```

<!-- 確かめた版 f9943c -->
