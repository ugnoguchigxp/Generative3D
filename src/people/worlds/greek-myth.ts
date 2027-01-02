/** Clothes for the gods on stage. The same robes and pins may be worn by a different cast. */
import type { Hair } from "../choices";
import { kind, type TopCut, type Detail } from "../wear-kind";
import { modernHair, type Role, type Set, type World } from "./world";

const linen = "#f4ebd6";
const gilt = "#d7a946";
const bronze = "#ab783e";
const sea = "#11564f";
const spring = "#aad197";
const wine = "#662d55";
const dress: TopCut = {
	hem: 0.12,
	ease: 0.023,
	loose: 0.95,
	flare: 0.093,
	neck: "boat",
	collar: "none",
	sleeve: 0.36,
	sleeveEase: 0.04,
	cuff: "plain",
	waist: 1.08,
	gathers: 13,
};
const wrapped = { ...dress, sleeve: 0.72, sleeveEase: 0.044 };
const court = {
	...dress,
	hem: 0.068,
	flare: 0.155,
	sleeve: 0.51,
	neck: "crew" as const,
};
const short = { ...dress, hem: 0.51, flare: 0.11 };
function robe(name: string, label: string, top: TopCut, details: Detail[]) {
	return kind({
		name,
		label,
		top,
		dress: true,
		under: true,
		details,
		colours: [linen, "#edcf8e", spring, sea, wine],
	});
}

function mantle(name: string, label: string, edge: string, detail: Detail) {
	return robe(
		name,
		label,
		{
			...wrapped,
			hem: 0.08,
			flare: 0.145,
			brooch: [0.057, 1.291, 0.068],
			drapeTrim: edge,
		},
		["drape", "wound", detail],
	);
}
interface Attire {
	hat?: [name: string, colour: string];
	beard?: string;
	jewels?: string;
	over?: [name: string, colour: string];
	shoulders?: [name: string, colour: string];
	shoes?: string;
	trim?: string;
}

/** Keep the silhouette and the colours together even when the role is cast by costume alone. */
function deity(
	name: string,
	label: string,
	sex: "women" | "men",
	ages: Role["ages"],
	hairStyle: NonNullable<Role["hairStyle"]>,
	hairColour: Hair,
	top: string,
	dye: string,
	a: Attire = {},
): Role {
	const set: Set = {
		top: [top],
		bottom: ["none"],
		shoes: [a.shoes ?? "sandals"],
		patterns: ["plain"],
	};
	if (a.over) set.over = [10, [a.over[0]]];
	const role: Role = {
		name,
		label,
		ages,
		often: sex === "women" ? [1, 0] : [0, 1],
		[sex]: set,
		hairStyle,
		hairColour,
		beard: a.beard ? [10, [a.beard]] : [0, []],
		necklace: a.jewels ? [10, [a.jewels], [a.jewels]] : [0, [], []],
		colours: {
			top: [dye],
			trim: [a.trim ?? gilt],
			shoes: ["#865233", "#a87345"],
			over: a.over && [a.over[1]],
			shoulders: a.shoulders && [a.shoulders[1]],
		},
	};
	if (a.hat) {
		role.hat = [10, [a.hat[0]]];
		role.hatColours = [a.hat[1]];
	}
	if (a.shoulders) role.shoulders = [10, [a.shoulders[0]]];
	return role;
}

const queen = { kind: "bigCurls", part: -0.32, full: -0.1 };
const poet = { kind: "mediumWaves", full: 0.5, part: -0.36 };

/** The paired pectorals, ribs and shoulder blades are worked into the plate itself. */
function chased(x: number, y: number, back: boolean) {
	const boss = (cx: number, cy: number, w: number, h: number) =>
		Math.max(0, 1 - ((x - cx) / w) ** 2 - ((y - cy) / h) ** 2) ** 2;
	if (back) return 0.018 * boss(0.072, 1.28, 0.081, 0.135);
	return (
		0.033 * boss(0.075, 1.296, 0.08, 0.098) +
		0.017 * boss(0.041, 1.215, 0.053, 0.049) +
		0.016 * boss(0.038, 1.135, 0.051, 0.05) +
		0.014 * boss(0.04, 1.055, 0.05, 0.05) +
		0.012 * boss(0.112, 1.113, 0.042, 0.124)
	);
}

/** All four breastplates fit over a chiton. Relief and skirt divisions belong to the cut. */
function plate(
	name: string,
	label: string,
	dye: string,
	detail: Detail,
	tabs: number,
	radius: number,
) {
	return kind({
		name,
		label,
		top: {
			hem: 0.847,
			ease: 0.034,
			loose: 0.27,
			below: 0.85,
			flare: 0.23,
			neck: "crew",
			collar: "none",
			sleeve: 0,
			strap: 0.186,
			waist: 1.02,
			relief: detail === "aegisBoss" ? undefined : chased,
			tabs,
			brooch: [0, 1.294, radius],
		},
		colours: [dye, bronze],
		details: detail === "aegisBoss" ? ["scales", detail] : [detail],
	});
}
export const greekMyth: World = {
	name: "greekMyth",
	label: "ギリシャ神話の神々",
	blend: "southEuropean",
	unknown: modernHair,
	never: ["glasses", "watch", "tights", "belt", "earrings"],
	garments: {
		top: [
			robe("olympianDrape", "回文縁の片肩衣", wrapped, [
				"drape",
				"wound",
				"meander",
			]),
			robe("seaDrape", "波文の片肩衣", wrapped, ["drape", "wound", "waveEdge"]),
			robe(
				"tideChiton",
				"波文の海神の長衣",
				{ ...dress, hem: 0.085, flare: 0.152 },
				["waveEdge"],
			),
			robe("peplos", "両肩留めのペプロス", dress, [
				"belted",
				"meander",
				"peplosPins",
			]),
			mantle(
				"thunderDrape",
				"雷霆の肩留めと金縁の片肩衣",
				"#efbf58",
				"thunder",
			),
			mantle("vineDrape", "葡萄と豹斑の片肩衣", "#e8bd64", "ivy"),
			mantle("shadowsDrape", "銀縁の冥王の片肩衣", "#cbc0ce", "underworld"),
			mantle("healerDrape", "蛇杖の肩留めの片肩衣", "#d4ae57", "serpentRod"),
			robe(
				"peacockPeplos",
				"孔雀の羽文の王妃の長衣",
				{ ...court, brooch: [0, 1.285, 0.055] },
				["goldBelt", "peacock"],
			),
			robe(
				"harvestPeplos",
				"麦の刺繍の長衣",
				{ ...court, brooch: [0, 1.29, 0.05] },
				["goldBelt", "harvest"],
			),
			robe(
				"springPeplos",
				"花を織り込んだ地上の長衣",
				{ ...court, neck: "boat", sleeve: 0.29 },
				["goldBelt", "blossoms"],
			),
			robe(
				"garnetPeplos",
				"柘榴文の王妃の長衣",
				{ ...court, brooch: [0, 1.287, 0.053] },
				["goldBelt", "pomegranate"],
			),
			robe(
				"hearthPeplos",
				"聖火と金縁の長衣",
				{ ...court, sleeve: 1.94, cuff: "bell", brooch: [0, 1.28, 0.052] },
				["goldBelt", "hearth"],
			),
			robe(
				"heraldChiton",
				"翼文と青い帯の短衣",
				{ ...short, brooch: [0, 1.324, 0.043] },
				["goldBelt", "herald", "meander"],
			),
			robe("smithChiton", "鍛冶場の短衣", { ...short, sleeve: 0.72 }, [
				"meander",
			]),
			robe(
				"shellPeplos",
				"貝留めの長衣",
				{ ...court, neck: "boat", sleeve: 0.2 },
				["seaFoam", "goldBelt", "waveEdge", "shellPins"],
			),
			robe(
				"huntChiton",
				"銀の肩帯付きの狩衣",
				{ ...short, hem: 0.56, brooch: [-0.056, 1.297, 0.047] },
				["huntStrap", "goldBelt", "meander"],
			),
			robe("travelChiton", "回文縁の短いキトン", short, [
				"belted",
				"meander",
				"peplosPins",
			]),
		],
		over: [
			kind({
				name: "forgeApron",
				label: "鋲と鎚を飾った鍛冶の革前掛け",
				top: {
					hem: 0.667,
					ease: 0.034,
					loose: 0.49,
					flare: 0.15,
					waist: 1.04,
					neck: "square",
					collar: "none",
					sleeve: 0,
					strap: 0.16,
					brooch: [0, 1.264, 0.064],
				},
				colours: ["#4e2d28", bronze],
				details: ["goldBelt", "forge"],
			}),
			plate(
				"lyreCuirass",
				"七弦の竪琴を飾った金の胸甲",
				"#edac33",
				"lyrePlate",
				20,
				0.077,
			),
			plate(
				"warCuirass",
				"交差する槍と青銅の筋肉胸甲",
				"#ad5a35",
				"spearPlate",
				16,
				0.068,
			),
			plate(
				"tideCuirass",
				"金の鱗と三叉の矛を飾った海緑の胸甲",
				"#1f8794",
				"tridentPlate",
				18,
				0.083,
			),
			plate(
				"aegis",
				"フクロウの胸飾りと鱗のアイギス",
				"#276272",
				"aegisBoss",
				22,
				0.088,
			),
		],
	},
	roles: [
		deity(
			"zeus",
			"ゼウスの雷霆の肩留めと王衣",
			"men",
			[55, 75],
			{ kind: "mediumWaves", full: 0.66, long: 0.3, part: -0.12 },
			"white",
			"thunderDrape",
			"#fff5df",
			{
				hat: ["oakDiadem", gilt],
				beard: "longFull",
				trim: "#354575",
				shoulders: ["cloak", "#45255d"],
			},
		),
		deity(
			"hera",
			"ヘラの孔雀の冠と王妃の衣",
			"women",
			[38, 56],
			{ kind: "looseBun", part: 0.2 },
			"darkBrown",
			"peacockPeplos",
			"#592657",
			{
				hat: ["polosVeil", gilt],
				trim: "#f3cc76",
				shoulders: ["cloak", "#1b595b"],
			},
		),
		deity(
			"poseidon",
			"ポセイドンの三叉の冠と海神の胸甲",
			"men",
			[44, 64],
			{ kind: "mediumWaves", full: 0.2, long: 0.23, part: 0.21 },
			"darkBrown",
			"tideChiton",
			sea,
			{
				hat: ["tridentCrown", gilt],
				beard: "longFull",
				over: ["tideCuirass", "#14786e"],
				shoulders: ["cloak", "#113449"],
				trim: "#edc265",
			},
		),
		deity(
			"artemis",
			"アルテミスの銀月と狩衣",
			"women",
			[19, 29],
			{ kind: "ponytail", full: 0.35, long: 0.49 },
			"chestnut",
			"huntChiton",
			"#255849",
			{
				hat: ["moonBand", "#dce9ef"],
				trim: "#cfdfed",
				shoes: "tallBoots",
				shoulders: ["cape", "#183c43"],
			},
		),
		deity(
			"apollo",
			"アポロンの金の鎧と月桂冠",
			"men",
			[19, 29],
			poet,
			"honey",
			"travelChiton",
			linen,
			{
				hat: ["laurel", "#78864a"],
				over: ["lyreCuirass", "#edac33"],
				shoulders: ["cape", "#9a3126"],
				trim: "#b27a26",
			},
		),
		deity(
			"apolloLyrist",
			"アポロンの月桂冠と長衣",
			"men",
			[19, 29],
			poet,
			"honey",
			"peplos",
			"#ffe6a5",
			{ hat: ["laurel", "#78864a"], trim: bronze, jewels: "chain" },
		),
		deity(
			"demeter",
			"デメテルの麦穂の冠と収穫の長衣",
			"women",
			[42, 62],
			{ kind: "looseBun", part: -0.38 },
			"lightBrown",
			"harvestPeplos",
			"#f3df9d",
			{
				hat: ["harvestWreath", gilt],
				trim: "#e4b654",
				shoulders: ["cloak", "#52602d"],
			},
		),
		deity(
			"aphrodite",
			"アフロディテの真珠の冠と貝留めの衣",
			"women",
			[22, 36],
			{ kind: "looseBun", full: 0.52, part: -0.47 },
			"copper",
			"shellPeplos",
			"#f2b2a3",
			{ hat: ["pearlShell", "#f8daaf"], jewels: "pearls", trim: "#ffe5b3" },
		),
		deity(
			"dionysus",
			"ディオニュソスの葡萄冠と豹斑の衣",
			"men",
			[23, 35],
			{ kind: "bigCurls", full: 0.35 },
			"blueBlack",
			"vineDrape",
			"#762443",
			{
				hat: ["vineWreath", "#486f42"],
				trim: "#efd4a0",
				shoulders: ["cape", "#462540"],
			},
		),
		deity(
			"ares",
			"アレスの青銅胸甲と赤い外套",
			"men",
			[30, 47],
			{ kind: "tightCurls" },
			"black",
			"chiton",
			"#861f1d",
			{
				hat: ["chalcidianHelmet", "#af6636"],
				beard: "trimmed",
				over: ["warCuirass", "#b9683a"],
				shoulders: ["cloak", "#be3025"],
				shoes: "tallBoots",
			},
		),
		deity(
			"athena",
			"アテナのペプロスとアイギス",
			"women",
			[25, 40],
			{ kind: "braid", long: 0.46 },
			"brown",
			"peplos",
			linen,
			{
				hat: ["atticHelmet", "#d99c40"],
				over: ["aegis", "#225663"],
				shoulders: ["cape", "#254870"],
			},
		),
		deity(
			"hephaestus",
			"ヘパイストスの鋲打ちの鍛冶装束",
			"men",
			[38, 58],
			{ kind: "curly", full: -0.25 },
			"auburn",
			"smithChiton",
			"#892f1c",
			{
				hat: ["smithPilos", "#623423"],
				beard: "full",
				over: ["forgeApron", "#4e2d28"],
				shoes: "tallBoots",
				trim: "#ca8646",
			},
		),
		deity(
			"hermes",
			"ヘルメスの翼帽と伝令の旅装",
			"men",
			[19, 31],
			{ kind: "waves" },
			"lightBrown",
			"heraldChiton",
			"#fff0c8",
			{
				hat: ["wingedPetasos", "#c47a31"],
				shoulders: ["cape", "#963021"],
				shoes: "wingedSandals",
				trim: "#dba13a",
			},
		),
		deity(
			"hades",
			"ハデスの黒鉄の冠と冥王の衣",
			"men",
			[46, 66],
			{ kind: "backWaves", long: 0.3 },
			"blueBlack",
			"shadowsDrape",
			"#261d39",
			{
				hat: ["shadesCrown", "#463549"],
				beard: "longFull",
				shoulders: ["cloak", "#361628"],
				trim: "#7d3045",
			},
		),
		deity(
			"persephone",
			"ペルセポネの地上の花衣",
			"women",
			[19, 27],
			queen,
			"chestnut",
			"springPeplos",
			"#aad197",
			{ hat: ["flowerWreath", "#ea7c83"], trim: "#fbe799" },
		),
		deity(
			"persephoneQueen",
			"ペルセポネの柘榴の王衣",
			"women",
			[19, 27],
			queen,
			"chestnut",
			"garnetPeplos",
			"#761938",
			{
				hat: ["garnetCrown", "#841f38"],
				trim: "#e8b466",
				shoulders: ["cloak", "#322139"],
			},
		),
		deity(
			"hestia",
			"ヘスティアの聖火の衣とヴェール",
			"women",
			[33, 55],
			{ kind: "looseBun", part: -0.5 },
			"brown",
			"hearthPeplos",
			"#a33320",
			{
				hat: ["sacredVeil", gilt],
				trim: "#eeb45d",
				shoulders: ["cloak", "#fcdfaf"],
			},
		),
		deity(
			"asclepius",
			"アスクレピオスの蛇杖の肩留めと医神の衣",
			"men",
			[48, 67],
			{ kind: "sweptWaves", full: 0.45, long: 0.26 },
			"grey",
			"healerDrape",
			"#f5edda",
			{
				hat: ["healerBand", linen],
				beard: "full",
				trim: "#176562",
				shoulders: ["cape", "#317775"],
			},
		),
	],
};
