# 再生画面のプログラムの分け方

シアターの再生画面は、作品が使う分だけのプログラムを読み込みます。西部劇は西部の衣装を、時代劇は昔の日本の衣装と城を、野球の作品は選手の動きを読み込み、ほかの作品はどれも読み込みません。

| 読み込む物 | 大きさ | 圧縮後 |
| --- | --- | --- |
| 分ける前に、どの作品も読み込んでいた分 | 6.6 MB | 2.5 MB |
| どの作品も読み込む分 | 3.2 MB | 1.1 MB |
| 屋外の広場（`stone-town` など）を使うと、さらに | 1.2 MB | 0.5 MB |
| 部屋（`room`）を使うと、さらに | 0.5 MB | 0.2 MB |
| 野球やサッカーの動きを使うと、さらに | 70 KB | 38 KB |
| 1つの時代の衣装を使うと、さらに | 1〜14 KB | 0.5〜5 KB |

## 分け方

[部品の表](../scripts/play/parts.ts)の1行が、1つの部品です。

- **時代と土地の衣装**　`ancient`（ギリシャとローマ）、`medieval`、`old-japan`、`taisho`、`gaslight`、`midcentury`、`western`、`norse`、`lands`、`future`、`work`、`occasion`、`sport`。今の服だけは、いつも読み込みます。服を指定しない人が着るからです。
- **[イタリア・ルネサンスの衣装](../scripts/people/README.md#ルネサンスの衣装)**　`renaissance` とその役、`farsetto` などの服は、型紙（`renaissance`）、髪型・平帽・服の装飾（`renaissance-attire`）、ダ・ヴィンチの長いひげを含む `han-attire` を読み込みます。`pageboy`、`florentineCurls`、`berretta` だけなら `renaissance-attire` だけです。
- **[バロックから帝政期の衣装](../scripts/people/README.md#バロックから帝政期の衣装)**　`baroque` とその役、`pannierGown` や `justaucorps` などの服は型紙（`baroque`）と髪型・二角帽・月桂冠・装飾（`baroque-attire`）を読み込みます。`pouf`、`powderedCurls`、`powderedQueue`、`bicorne`、`laurel` を単独で指定すると `baroque-attire` だけです。
- **[印象派とその周辺の画家の衣装](../scripts/people/README.md#印象派の衣装)**　`impressionism` とその役、`artistSmock`、`promenadeDress`、`sackCoat` は、型紙（`impressionism`）、巻き毛・帽子・服の装飾（`impressionism-attire`）、ピサロの白ひげを含む `han-attire` を読み込みます。`templeCurls`、`beret`、`plumedHat`、`violets` を単独で指定すると `impressionism-attire` だけです。
- **[後漢末・三国志の衣装](../scripts/people/README.md#三国志の衣装)**　`threeKingdoms`、`threeKingdoms.kongming` などの役、`hanRobe` などの単品の服は、衣装の表と型紙（`three-kingdoms`）と、冠・ひげ・眼帯・服の装飾（`han-attire`）を呼びます。綸巾 `guanJin`、長いひげ `flowingBeard`、左眼帯 `eyePatch` などを単独で使うときは `han-attire` だけです。軍勢などの群衆を出すだけではどちらも付きません。
- **舞台**　1つずつ。日本の城、ベネチア、駅、船、蒸気の街、屋外の広場など。
- **大勢の人**　軍勢（`ranks`）、見物人（`onlookers`）、客席、チェス盤、柱廊（`stoa`）。その時代の衣装も一緒に読み込みます。
- **大きな小道具と魔法**　題字、着陸の眺め、展示品、ロゴ、1つの話だけで使う模型など。
- **野球とサッカー**　動き（`ballgames`）と、チームの一覧（`teams`）。

ジャンルでまとめず、名前ごとに分けてあります。西部の酒場に駅が出てくる話でも、その2つだけで済みます。

## 読み込む物の決まり方

ギリシャ神話の[神々の衣装](../catalog/people/worlds/greek-myth.md)は `greekMyth`、その役や専用の服を指定した作品に付きます。型紙の `greek-myth` と飾りの `greek-attire` のほか、古代の衣、月桂冠、鱗模様をそれぞれ `ancient`、`baroque-attire`、`han-attire` から使います。花冠 `flowerWreath` や翼の旅帽 `wingedPetasos` を単独で選ぶときは `greek-attire` だけです。

作品を公開するときに、台本にある言葉から決まります。`"like": "steam-street"` があれば蒸気の街を、`"costume": "western.sheriff"` があれば西部の衣装を付けます。同じ言葉が別の意味で出てきたときは、使わない部品が付くだけで、絵は変わりません。台本に間違いがあるときは、使える名前を画面に出すので、全部を付けます。

衣装の指定を調べるため、どの時代も役と服の名前は共通のプログラムに残します。古代と中世の両方で使うマントなど、複数の時代の役が着る服には、共通のプログラムに型紙も残します。

- 試写とエピソード（`play.html`）は、要る部品を `verification-reports/theater/program/` から読み込みます。部品は全作品で共用します。サーバーは要りません。
- 制作画面のように1つのページで返すときは、要る部品だけをページに書き込みます。
- `works/` の映画は、自分のプログラムに人の部品を含みます。使わない衣装とチームと球の動きは、組むときに外します。
- 分ける前に公開した作品は、全部の部品を読み込んで、前と同じに動きます。

## 足すとき

元のコードの書き方は変わりません。ふつうに `import` します。分けるのは、プログラムを組む[所](../scripts/play/program.ts)です。

1. 新しい舞台は、[登録の一覧](../scripts/play/registered.ts)と[作り手の一覧](../scripts/play/makers.ts)に足したあと、部品の表に1行足します。

   ```ts
   "my-stage": stage("my-stage"),
   ```

   `src/stages/my-stage/` の `index.ts`（描く）と `plan.ts`（検査用の数字）が、`my-stage` と書いた作品だけに付きます。ファイルの名前や呼び名が違うときは、`files` と `words` を書きます。
2. 別の部品が要るときは、`needs` にその名前を書きます。
3. `bun run test test/theater-parts.test.ts` を通します。登録した名前のそれぞれについて、付く部品だけで全部そろうかを確かめます。

表に足さなくても動きます。ただし、どの作品にも読み込まれます。数KBの物は、分けないほうが簡単です。

表の言葉が足りずに、要る部品が付かなかったときは、再生画面が「この作品に付いていない部品です」と止まります。別の服や動きに黙って替わることはありません。
