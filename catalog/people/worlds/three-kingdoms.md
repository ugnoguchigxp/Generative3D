# 後漢末・三国志の衣装（武将の平服と鎧、軍師の綸巾、君主の礼服）

襟を斜めに合わせた袍を帯で締め、頭巾や冠をかぶる。合戦の鎧は肩の板が段々に重なり、籠手が前腕を、腰甲が腿を覆う。『三国志演義』や後世の図像をもとに舞台向けに形と色を決めた創作。

- 使える所: JSON の台本
- 別名: 三国志、三國志、三国志演義、後漢、漢服、中国の着物、武将の衣装、平服、非武装、甲冑、鎧、兜、頭巾、冠、長いひげ、諸葛亮の綸巾、劉備の旅装、関羽の美髯、張飛の虎ひげ、趙雲の銀甲、黄忠の白ひげ、曹操の梁冠、曹仁の鱗甲、夏侯惇の眼帯、呂布の雉尾、周瑜の頭巾、孫権の錦袍、諸葛瑾の長袍、Three Kingdoms、Hanfu、Chinese armour
- 向く: 旅装の劉備が孔明を訪ねる三顧の礼。関羽や張飛が鎧を外して集まる場面。合戦の支度をした将軍が街道で待つ場面
- 向かない: 遠くで二つの軍勢が隊列を組んで向き合う場面には `props/ranks` を使う
- 置き方: 演者ごとに下の表から衣装を選ぶ。街道の例では `stages/plain-road` の `road-middle` に一人立たせる
- 着替え: 「著名人プロフィール」で「平服」か「合戦の鎧」を検索し、人物の「衣装」で切り替える。張飛・関羽・趙雲・黄忠・曹仁・夏侯惇・呂布は平服、胴甲、合戦の鎧の三通り
- 配役: 衣装だけを選ぶと顔は演者ごとに変わる。同じ顔を使うときは[人物台帳から衣装を指定する](../../../scripts/people/README.md#三国志の衣装)
- 撮り方: 街道で翼飾りの兜と長靴を一緒に見せるなら全身。膝まで寄ると肩当てと籠手の縁が見える。胸まで寄ると翼の先が切れることがある
- 小物: [冠やひげ、左眼帯](../../../scripts/people/README.md#三国志の衣装)は別々に選べる。夏侯惇の負傷前は左眼帯を外す
- 読み込み: シアターでは[衣装や小物を指定した作品にだけ](../../../docs/theater-parts.md)三国志の部品を読み込む

| 値 | 名前 | 呼び名 | 見た目 |
| --- | --- | --- | --- |
| `threeKingdoms.kongming` | 諸葛亮の軍師姿 | 蜀、孔明、諸葛孔明、Zhuge Liang | ひだのある綸巾と白い袍に、八卦を縁に入れた広袖の鶴氅を羽織る |
| `threeKingdoms.liuBeiVisit` | 劉備の訪問着 | 蜀、玄徳、三顧の礼、草廬、Liu Bei | 小冠をかぶり、白い旅の袍に藍の外套を掛け、長靴を履く |
| `threeKingdoms.liuBei` | 劉備の礼服 | 蜀、玄徳、即位、皇帝、Liu Bei | 冕冠の前に玉が垂れ、黒い礼服の前に朱の布が下がる |
| `threeKingdoms.liuBeiBattle` | 劉備の合戦の鎧 | 蜀、玄徳、出陣、Liu Bei | 房飾りの兜に茶色の魚鱗甲。腰甲の下に白い裾が見える |
| `threeKingdoms.guanYuRobe` | 関羽の平服 | 蜀、雲長、美髯公、非武装、Guan Yu | 緑の頭巾と足首までの緑の長袍。黒いひげが帯まで届く |
| `threeKingdoms.guanYu` | 関羽の胴甲 | 蜀、雲長、関公、Guan Yu | 緑の頭巾と袍に小札の胴甲を重ね、長いひげが胸を覆う |
| `threeKingdoms.guanYuBattle` | 関羽の合戦の鎧 | 蜀、雲長、重装、Guan Yu | 翼飾りの兜と金縁の深緑の魚鱗甲。ひげの両脇に肩当てが見える |
| `threeKingdoms.zhangFeiRobe` | 張飛の平服 | 蜀、翼徳、益徳、非武装、Zhang Fei | 黒頭巾と虎ひげ。赤褐色の長袍を黒い帯で締める |
| `threeKingdoms.zhangFei` | 張飛の胴甲 | 蜀、翼徳、益徳、Zhang Fei | 黒頭巾と虎ひげ。赤褐色の短衣に丸い護心鏡のある黒い胴甲 |
| `threeKingdoms.zhangFeiBattle` | 張飛の合戦の鎧 | 蜀、翼徳、重装、Zhang Fei | 房飾りの兜と黒い小札甲。護心鏡の下から腿まで腰甲が続く |
| `threeKingdoms.zhaoYunRobe` | 趙雲の平服 | 蜀、子龍、趙子龍、非武装、Zhao Yun | 小冠に白い長袍。襟と帯と袖口に紺の縁が入る |
| `threeKingdoms.zhaoYun` | 趙雲の銀甲 | 蜀、子龍、白袍、Zhao Yun | 房飾りの銀兜と銀の鱗甲に、紺の外套を掛ける |
| `threeKingdoms.zhaoYunBattle` | 趙雲の合戦の鎧 | 蜀、子龍、銀の甲冑、Zhao Yun | 金の翼飾りの兜と紺で縁取った銀の魚鱗甲。腕に銀の籠手 |
| `threeKingdoms.huangZhongRobe` | 黄忠の平服 | 蜀、漢升、老将、非武装、Huang Zhong | 小冠と白ひげに黄土色の長袍 |
| `threeKingdoms.huangZhong` | 黄忠の胴甲 | 蜀、漢升、老将、Huang Zhong | 白ひげに銅色の房飾りの兜、茶の胴甲と黄土色の袍 |
| `threeKingdoms.huangZhongBattle` | 黄忠の合戦の鎧 | 蜀、漢升、老将、Huang Zhong | 白ひげの下に金色の護心鏡。茶の肩当てと籠手が付く |
| `threeKingdoms.caoCao` | 曹操の丞相姿 | 魏、孟徳、曹孟徳、Cao Cao | 梁冠をかぶり、菱文を散らした黒い錦袍に紅の外套を掛ける |
| `threeKingdoms.caoCaoBattle` | 曹操の合戦の鎧 | 魏、孟徳、出陣、Cao Cao | 翼飾りの兜に黒い小札甲。胸には銅色の護心鏡 |
| `threeKingdoms.caoRenRobe` | 曹仁の平服 | 魏、子孝、非武装、Cao Ren | 文官の冠と短いひげに、紺の長袍 |
| `threeKingdoms.caoRen` | 曹仁の胴甲 | 魏、子孝、守将、Cao Ren | 兜と鉄色の鱗甲に茶色の肩掛け。膝の上で短衣が終わる |
| `threeKingdoms.caoRenBattle` | 曹仁の合戦の鎧 | 魏、子孝、守将、Cao Ren | 鉄色の兜と腿まで続く魚鱗甲。両腕も鉄色の板で覆う |
| `threeKingdoms.xiahouDunRobe` | 夏侯惇の平服 | 魏、元譲、非武装、Xiahou Dun | 黒い頭巾と紫の長袍に左眼帯 |
| `threeKingdoms.xiahouDun` | 夏侯惇の胴甲 | 魏、元譲、隻眼、Xiahou Dun | 左眼帯と紺の兜。紫の袍に紺の胴甲と外套 |
| `threeKingdoms.xiahouDunBattle` | 夏侯惇の合戦の鎧 | 魏、元譲、隻眼、Xiahou Dun | 左眼帯と紺の小札甲。銀色の護心鏡と腕の縁取りが目立つ |
| `threeKingdoms.zhouYu` | 周瑜の都督姿 | 呉、公瑾、美周郎、Zhou Yu | 白い絹の頭巾と紺の袍に、赤い縁の白い上着 |
| `threeKingdoms.zhouYuBattle` | 周瑜の合戦の鎧 | 呉、公瑾、水軍、Zhou Yu | 房飾りの銀兜と赤い縁の銀の魚鱗甲 |
| `threeKingdoms.sunQuan` | 孫権の君主姿 | 呉、仲謀、江東、Sun Quan | 金飾りの冠と赤茶のひげ。深紅の錦袍の裾に金の回文 |
| `threeKingdoms.sunQuanBattle` | 孫権の合戦の鎧 | 呉、仲謀、出陣、Sun Quan | 翼飾りの兜に銅色の小札甲。護心鏡と肩当ての縁が赤い |
| `threeKingdoms.zhugeJin` | 諸葛瑾の使者姿 | 呉、子瑜、文官、Zhuge Jin | 黒い冠に淡い長袍。青緑の上着の前に二筋の明るい縁が走る |
| `threeKingdoms.luBuRobe` | 呂布の平服 | 奉先、呂奉先、非武装、Lü Bu | 小冠に菱文のある赤い錦袍。腰を黒い帯で締める |
| `threeKingdoms.luBu` | 呂布の胴甲 | 奉先、双雉尾冠、Lü Bu | 二本の長い雉尾が弧を描く。緋の袍と外套に黒い胴甲 |
| `threeKingdoms.luBuBattle` | 呂布の合戦の鎧 | 奉先、双雉尾冠、Lü Bu | 雉尾の冠に赤い小札甲。胸の護心鏡と肩当てに金の縁 |
| `threeKingdoms.official` | 文官 | 漢の役人、官吏、official | 背の高い黒い冠と、帯を締めた広袖の長袍 |
| `threeKingdoms.general` | 将軍 | 漢の武将、将校、general | 兜と小札の胴甲に長い外套。袍の裾から長靴が見える |
| `threeKingdoms.soldier` | 兵士 | 漢兵、歩兵、soldier | 頭巾か兜と短衣に胴甲。膝の辺りに袴が見える |
| `threeKingdoms.lady` | 貴婦人 | 漢の婦人、貴人、noblewoman | 髪を結い、広袖の長袍を帯で締める。花柄の袍もある |
| `threeKingdoms.villager` | 村人 | 庶民、農民、villager | 短衣と足首を絞った袴。布を頭に巻く姿もある |

将軍に翼飾りの兜と魚鱗甲を着せ、外套を外して肩当てを見せる例。

```json
{ "format": 2, "title": "街道で待つ将軍", "seed": 1,
  "cast": [{ "id": "general", "name": "将軍", "person": {
    "seed": 14, "costume": "threeKingdoms.general",
    "hair": { "hat": "wingedHelmet" },
    "wear": { "over": "heavyScales", "shoulders": "none" }
  } }],
  "props": [],
  "scenes": [{ "id": "s1", "title": "街道", "stage": "plain-road", "time": "day", "seen": "as-film",
    "begins": { "at": { "general": "road-middle" } },
    "beats": [
      { "id": "b1", "events": [{ "id": "e1", "do": "shot", "on": "general", "size": "whole" }, { "id": "e2", "do": "wait", "long": "long" }] },
      { "id": "b2", "events": [{ "id": "e3", "do": "shot", "on": "general", "size": "knees" }, { "id": "e4", "do": "wait", "long": "long" }] }
    ] }] }
```

<!-- 確かめた版 2615d2 -->
