/** What a work may ask of its people: a small part of what the makers of people know, enough to tell a role by. */
import { beards, brows, hairs } from "../../src/people/choices";
import { bodyDials, moodDials } from "../../src/people/dials";
import { costumes, worlds } from "../../src/people/costumes";
import { YOUNGEST } from "../../src/people/growth";
import { hairKinds, hats } from "../../src/people/hair";
import { closet } from "../../src/people/understood";
import { common } from "../../src/people/wear-kinds";

type Named = { name: string; label: string };
/** One thing to choose: `way` leads to it in what is asked of a person, and `label` is what people read. */
export type Choice = { way: readonly string[]; label: string } & (
	| { kinds: readonly { value: string | number; label: string }[] }
	| { low: number; high: number; step: number }
);
const kinds = (way: string[], label: string, list: readonly Named[]) => ({
	way,
	label,
	kinds: list.map(({ name, label }) => ({ value: name, label })),
});
const build = Object.values(bodyDials)
	.flat()
	.filter(({ name }) => ["height", "weight", "muscle"].includes(name));

export const choices: readonly Choice[] = [
	{
		way: ["sex"],
		label: "性別",
		kinds: [
			{ value: -1, label: "女性" },
			{ value: 1, label: "男性" },
		],
	},
	{ way: ["age"], label: "年齢", low: YOUNGEST, high: 85, step: 1 },
	...build.map(({ name, label, low, high }) => ({
		way: ["body", name],
		label,
		low,
		high,
		step: 0.1,
	})),
	kinds(["costume"], "衣装", costumes),
	kinds(["hair", "kind"], "髪型", hairKinds),
	kinds(["hair", "hat"], "帽子", hats),
	kinds(
		["look", "hair"],
		"髪の色",
		Object.entries(hairs).map(([name, [label]]) => ({ name, label })),
	),
	kinds(["wear", "top"], "上着", closet.top),
	kinds(["wear", "over"], "羽織る物", closet.over),
	kinds(["wear", "bottom"], "下", closet.bottom),
	kinds(["wear", "shoes"], "靴", closet.shoes),
	kinds(["wear", "shoulders"], "肩に掛ける物", closet.shoulders),
	kinds(["wear", "waist"], "腰に着ける物", closet.waist),
	kinds(["wear", "slung"], "かばんと帯", closet.slung),
];

const told = (...way: string[]) => {
	const one = choices.find((it) => it.way.join() === way.join())!;
	return "kinds" in one
		? one.kinds.map(({ value }) => value).join(", ")
		: `${one.low} to ${one.high}`;
};
/** So close to another that a writer has no need of it: people who choose by eye still have them all. */
export const spare = new Set([
	"teeTucked",
	"longTee",
	"shirtRolled",
	"bandShirt",
	"shirtTucked",
	"printShirt",
	"tunic",
	"embroidered",
	"looseDress",
	"longCardigan",
	"wrapCoat",
	"slim",
	"sweatpants",
	"palazzo",
	"cropped",
	"culottes",
	"borderSkirt",
	"easyTrousers",
	"openShirt",
	"trackPants",
	"runners",
	"slipOns",
]);
const seen = (
	slot: "top" | "over" | "bottom" | "shoes" | "shoulders" | "waist" | "slung",
) =>
	(slot in common ? common[slot as keyof typeof common] : closet[slot])
		.map(({ name }) => name)
		.filter((name) => !spare.has(name))
		.join(", ");
const named = (list: readonly { name: string }[]) =>
	list.map(({ name }) => name).join(", ");
/** What the short name of a world does not tell. */
const when: Record<string, string> = {
	today: "what people wear today",
	work: "today, at their work",
	occasion: "today, on a day or at an hour that has its own clothes",
	oldJapan: "Japan before 1868, as in its old tales",
	jidaigeki:
		"Sengoku and Edo Japan, swordsmen, Tokaido travellers, town officers, firefighters, foot soldiers and commanders",
	japanPeriods:
		"Japan in the Yayoi, Asuka, Heian, Kamakura and Muromachi periods, including the court, onmyoji and warriors",
	taisho: "Japan from 1890 to 1926",
	ancient: "Greece, Rome, Egypt, the lands of the Bible",
	greekMyth: "Greek gods of Olympus, the underworld and healing",
	threeKingdoms:
		"China in the late Eastern Han and Three Kingdoms, including Zhuge Liang (kongming), Liu Bei and Guan Yu",
	medieval: "medieval Europe, and fairy tales of kings, wizards and forests",
	renaissance:
		"Italy in the 15th and 16th centuries, artists, apprentices and patrons",
	norse:
		"Iceland, Greenland and Scandinavia about the year 1000, and the ships of the Vikings",
	gaslight: "cities from 1870 to 1929",
	impressionism:
		"Impressionists and related painters in France, outdoor painting, studio smocks and salon dress",
	baroque:
		"Baroque and Rococo courts to the early 1800s in Europe and America, including Mozart, Marie Antoinette, Napoleon, Washington, Goethe and Rousseau",
	midcentury: "1930 to 1979",
	lands: "still worn in one part of the world",
	future: "some years on",
	stage: "who stands on a stage outside the play",
};
/** The same for a program that writes. */
export const traits = `- seed: a whole number; it settles all that is not asked for, so give each person another
- sex: -1 a woman, 1 a man; age: ${told("age")}; whoever is under 18 gets the build, the face and the height of that age by itself, so ask for neither times nor a large head
- body, 0 as most people are: { ${build.map(({ name }) => `${name}: ${told("body", name)}`).join(", ")} }
- costume: "world.role", or "world" for anybody of it. It settles all they have on, hair and hat as well, in colours that go together. Vary roles, body, kinds, hair, blend, patterns and accessories across supporting/mob cast (unless intentionally reusing a recurring star-system character). Do NOT use Muslim religious attire (hijab, turban, today.headscarf, today.turban, lands.abaya, lands.thawb) unless the story is actually about Muslims.
${worlds.map(({ name, roles }) => `  - ${name} (${when[name]}): ${roles.map((it) => it.name).join(", ")}`).join("\n")}
- look, { hair }, its colour: ${told("look", "hair")}; for distinct characters or real people you may also set beard, a name and no number: ${named(beards)}; brow, a name as well: ${named(brows)}; blush, nasolabial, eyeBags, browFurrow, foreheadLines (each 0 to 1)
- likeness: 0 to 1 (optional; 0 default for stylized crowd, 0.8 to 1 keeps real skeletal proportions and suppresses anime cheeks/eyes for named or real people)
- kinds: optional { contour, eyes, nose, mouth, ears } when a specific silhouette is needed
- hair: { kind, hat }; kind: ${told("hair", "kind")}; hat: ${told("hair", "hat")}; optional recess (0 to 1), bald (none, receding, crown, horseshoe), grey (0 to 1), line (-1 to 1)
- wear, only for a piece that the story speaks of, "none" for nothing; the costume settles the others: { ${(["top", "over", "bottom", "shoes", "shoulders", "waist", "slung"] as const).map((slot) => `${slot}: ${seen(slot).replace("none, ", "")}`).join("; ")} }
- mood, each 0 to 1: { ${moodDials.map(([name]) => name).join(", ")} }`;
