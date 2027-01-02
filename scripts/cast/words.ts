/** What a person's file says in numbers and in names of parts, in the words that people ask with. See ./seek.ts. */
import { beards, hairs } from "../../src/people/choices";
import { costumes } from "../../src/people/costumes";
import { hairKinds, hats } from "../../src/people/hair";
import { kits, kitted } from "../../src/people/kits";
import { closet } from "../../src/people/understood";
import { merged, type OnFile } from "./form";

const year = (it: number) => (it < 0 ? `紀元前${-it}` : String(it)) + "年";
const label = (
	list: readonly { name: string; label: string }[],
	name: string | undefined,
) =>
	name && name !== "none"
		? list.find((it) => it.name === name)?.label
		: undefined;
const listed = (words: readonly (string | undefined)[]) =>
	words.filter((word) => word !== undefined).join("、");
/** (These two are called on the page by where they grow.) */
const grown: Readonly<Record<string, string>> = {
	circle: "口ひげとあごひげ",
	full: "顔じゅうのひげ",
};
const bare: Readonly<Record<string, string>> = {
	horseshoe: "はげ頭",
	crown: "頭のてっぺんがはげている",
	receding: "額の生え際が後退している",
};
/** (The page calls the dye by its colour alone.) */
const aged: Readonly<Record<string, string>> = {
	white: "白髪",
	silver: "銀色の白髪",
	grey: "白髪まじりの灰色の髪",
};
/** Below and above what is usual. What nobody would say of a face is not here. */
const traits: Readonly<Record<string, readonly [string, string]>> = {
	length: ["顔が短い", "面長"],
	jaw: ["あごが細い", "えらが張っている"],
	cheek: ["ほおがこけている", "ほおがふっくらしている"],
	chinLength: ["あごが短い", "あごが長い"],
	chinProjection: ["あごが引っこんでいる", "あごが出ている"],
	forehead: ["額が狭い", "額が広い"],
	tilt: ["たれ目", "つり目"],
	opening: ["目が細い", "目がぱっちりしている"],
	eyeWidth: ["目が小さい", "目が大きい"],
	spacing: ["目が寄っている", "目が離れている"],
	browWeight: ["眉が薄い", "眉が太い"],
	noseLength: ["鼻が短い", "鼻が長い"],
	noseWidth: ["鼻が細い", "鼻が大きい"],
	projection: ["鼻が低い", "鼻が高い"],
	noseBridge: ["鼻すじが低い", "鼻すじが通っている"],
	mouthWidth: ["口が小さい", "口が大きい"],
	lowerLip: ["唇が薄い", "唇が厚い"],
	upperLip: ["唇が薄い", "唇が厚い"],
	corners: ["口角が下がっている", "口角が上がっている"],
	earSize: ["耳が小さい", "耳が大きい"],
	earSpread: ["耳が寝ている", "耳が立っている"],
	neck: ["首が細い", "首が太い"],
	height: ["背が低い", "背が高い"],
	shoulders: ["肩幅が狭い", "肩幅が広い"],
	waist: ["やせている", "恰幅がよい"],
};

/** #8c3f3c is asked for as red. */
export function colour(hex: string | undefined) {
	const [r, g, b] = (/^#(..)(..)(..)$/.exec(hex ?? "") ?? [])
		.slice(1)
		.map((it) => parseInt(it, 16) / 255);
	if (r === undefined || g === undefined || b === undefined) return undefined;
	const most = Math.max(r, g, b);
	const spread = most - Math.min(r, g, b);
	const light = most - spread / 2;
	const full = spread && spread / (1 - Math.abs(2 * light - 1));
	if (light < 0.16) return "黒い";
	if (light > 0.82 && spread < 0.16) return "白い";
	if (full < 0.12) return light < 0.25 ? "黒い" : "灰色の";
	const turn =
		(most === r
			? (g - b) / spread
			: most === g
				? 2 + (b - r) / spread
				: 4 + (r - g) / spread) * 60;
	const hue = (turn + 360) % 360;
	if (hue < 14 || hue >= 340) return light > 0.7 ? "桃色の" : "赤い";
	if (hue < 65 && (light < 0.45 || full < 0.35))
		return light > 0.65 ? "生成りの" : "茶色の";
	if (hue < 38) return "橙色の";
	if (hue < 65) return "黄色い";
	if (hue < 170) return "緑の";
	if (hue < 255) return light < 0.3 ? "紺色の" : "青い";
	return hue < 295 ? "紫の" : "桃色の";
}

/** Who it is, the head and the clothes, each a list of words. Numbers that only the maker of people reads are left out. */
export function inWords(it: OnFile) {
	const own = merged(it.base, it.variants[it.usual]!);
	const asked = kitted(own);
	const { sex = 0, look, wear = {}, hair = {} } = asked;
	const beard =
		look?.beard === "shadow"
			? undefined
			: (grown[look?.beard ?? ""] ?? label(beards, look?.beard));
	const glasses = label(closet.glasses, wear.glasses);
	const card = it.card as
		{ looks?: { traits?: Record<string, unknown> } } | undefined;
	const marked = Object.entries(card?.looks?.traits ?? {}).map(
		([axis, own]) => {
			const { level, importance } = (
				typeof own === "object" ? own : {}
			) as Record<string, string | undefined>;
			return importance === "main"
				? traits[axis]?.[/high/i.test(level ?? "") ? 1 : 0]
				: undefined;
		},
	);
	const greek = asked.costume?.startsWith("greekMyth.");
	const garment = (part: "top" | "over" | "bottom") => {
		const what = label(closet[part], wear[part]);
		// The dye covers only the ground of an embroidered robe or a chased plate.
		if (greek || wear[part] === "lyreCuirass" || wear[part] === "warCuirass")
			return what;
		return what && (colour(wear[`${part}Colour`]) ?? "") + what;
	};
	const dye = hairs[look?.hair as keyof typeof hairs]?.[0];
	const eyes = glasses && `眼鏡（${glasses}）`;
	// The bare crown under a chonmage is shaved for the hairstyle.
	const hairline = hair.kind === "chonmage" ? "月代" : bare[hair.bald ?? ""];
	const period = asked.costume?.startsWith("jidaigeki.");
	// Search terms for the group of outfits, separate from the biography.
	const terms = asked.costume?.startsWith("impressionism.")
		? ["印象派", "印象主義", "Impressionism"]
		: [];
	if (greek) terms.push("ギリシャ神話", "ギリシア神話", "Greek mythology");
	// The actors from Thor's wedding still wear their original costume by default.
	if (
		asked.costume?.startsWith("asgard.") ||
		it.card?.outfits?.some(({ costume }) => costume.startsWith("asgard."))
	)
		terms.push("北欧神話", "エッダ", "Norse mythology", "Asgard");
	if (period) terms.push("時代劇");
	if (it.profile?.includes("ポスト印象派"))
		terms.push("後期印象派", "Post-Impressionism");
	if (look?.hair === "copper" && look.beard === "full")
		terms.push("赤ひげ", "赤髭");
	return {
		terms,
		beard,
		sex: sex > 0 ? "男性" : sex < 0 ? "女性" : "人",
		who: listed([
			sex > 0 ? "男性" : sex < 0 ? "女性" : undefined,
			it.region === "japan"
				? "日本"
				: it.region === "west"
					? "欧米"
					: undefined,
			it.born === undefined ? undefined : year(it.born) + "生まれ",
			it.died === undefined ? undefined : year(it.died) + "没",
			beard,
			eyes,
			hair.bald === "horseshoe" && hair.kind !== "chonmage"
				? bare.horseshoe
				: undefined,
		]),
		face: listed([...new Set(marked), beard, eyes]),
		hair: listed([
			aged[look?.hair ?? ""] ?? (dye && dye + "の髪"),
			label(hairKinds, hair.kind),
			hairline,
			label(hats, hair.hat),
		]),
		clothes: listed([
			label(kits, own.kit),
			label(costumes, asked.costume),
			garment("top"),
			garment("over"),
			garment("bottom"),
			period || wear.shoes === "wingedSandals"
				? label(closet.shoes, wear.shoes)
				: undefined,
			label(closet.shoulders, wear.shoulders),
			label(closet.necklace, wear.necklace),
			label(closet.mark, wear.mark),
			label(closet.waist, wear.waist),
		]),
	};
}
