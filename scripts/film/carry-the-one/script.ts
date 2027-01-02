import { join } from "node:path";
import { keepPart } from "../json/keep";
// 表示と収録に使う言葉は、場面ごとに台本から抜き出す。行の名前は「場面-何番目」。
const home = join(import.meta.dir, "../../../works/carry-the-one");
const md = await Bun.file(join(home, "screenplay.md")).text();
const [heading = "", ...sections] = md.split(/^## /m);
const scenes = sections.map((section, i) => ({
	name: section.split("\n")[0]!.split("　")[1]!,
	lines: Array.from(
		section.matchAll(/^\*\*([^*]+)\*\*「(.+)」$/gm),
		([, voice, text], j) => ({ id: `${i + 1}-${j + 1}`, voice, text }),
	),
}));
if (scenes.length !== 14 || scenes.some(({ lines }) => !lines.length))
	throw new Error("場面と声の対応を更新してください");
const title = heading.split("\n")[0]!.slice(2);
const split = title.indexOf("、") + 1;
const announced = {
	lead: title.slice(0, split),
	main: title.slice(split),
	under: "計算機から　コンピュータへ",
};
const credit = md.match(/字幕だけ：「([^」]+)」/)![1]!;
const file = join(home, "script.json");
await keepPart(
	file,
	"scripts/film/carry-the-one/script.ts で screenplay.md から転記。",
	{ announced, title, credit, scenes },
);
console.log(
	scenes.map(({ name, lines }) => `${name} ${lines.length}`).join(" / "),
	scenes.flatMap(({ lines }) => lines).length,
);
