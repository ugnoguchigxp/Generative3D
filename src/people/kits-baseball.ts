/**
 * Baseball teams of a city and a year, told by their colours and the cut of their time alone: no letter, badge or
 * maker's sign. docs/players.md tells what is known of each.
 */
import type { Kit } from "./kits";
import type { Outfit } from "./outfit";

const white = "#f0eee7";
const cream = "#ebe4d2";
const grey = "#a5a4a6";
const black = "#25242a";
const navy = "#1f2a4d";
const red = "#c8202f";
const orange = "#ef6c23";
const blue = "#1f4fa8";
const teal = "#1f6d70";

type More = Partial<Outfit>;
type Cut = "baseballFlannel" | "baseballKnit" | "baseballNow";
/** Cloth, the team's colour, and a second one for the edges of the figures and the peak of the cap. */
const team = (
	name: string,
	label: string,
	costume: Cut,
	[cloth, colour, edge]: [string, string, string?],
	more: More = {},
): Kit => ({
	name,
	label,
	costume: `sport.${costume}`,
	wear: {
		pattern: "plain",
		bottomPattern: "plain",
		blocks: "none",
		topColour: cloth,
		bottomColour: cloth,
		blocksColour: colour,
		patternColour: colour,
		bottomBlocks: "none",
		bottomBlocksColour: colour,
		undershirtColour: colour,
		stockingsColour: colour,
		numberColour: colour,
		numberEdgeColour: edge ?? colour,
		shoeColour: black,
		belt: costume === "baseballKnit" ? "cloth" : "black",
		...more,
	},
	hair: {
		hat: costume === "baseballFlannel" ? "oldBallCap" : "ballCap",
		hatColour: colour,
	},
});
const lined: More = { pattern: "chalkLines", bottomPattern: "chalkLines" };
const behind: More = { numberFront: "none" };

const remembered: Kit[] = [
	team("new-york-1927", "ニューヨーク 1927", "baseballFlannel", [cream, navy], {
		...lined,
		top: "flannelJersey",
	}),
	team("tokyo-1963", "東京 1963", "baseballFlannel", [cream, black, orange], {
		top: "flannelJersey",
		blocks: "piping",
		blocksColour: orange,
		numberFront: "side",
	}),
	team("tokyo-1977", "東京 1977", "baseballKnit", [white, black, orange], {
		blocks: "trims",
		blocksColour: orange,
		bottomBlocks: "sideBand",
		bottomBlocksColour: orange,
		stockingsColour: orange,
	}),
	team("new-york-2000", "ニューヨーク 2000", "baseballNow", [white, navy], {
		...lined,
		...behind,
	}),
	team("seattle-2010", "シアトル 2010", "baseballNow", [white, navy, teal], {
		blocks: "piping",
		blocksColour: teal,
		undershirt: "long",
	}),
	team("new-york-2022", "ニューヨーク 2022", "baseballNow", [white, navy], {
		...lined,
		...behind,
	}),
	team("los-angeles-2024", "ロサンゼルス 2024", "baseballNow", [white, blue], {
		numberFront: "side",
		numberFrontColour: red,
	}),
];
const countries: Kit[] = [
	team(
		"japan-2023-baseball",
		"日本（野球） 2023",
		"baseballNow",
		[white, navy, red],
		{
			...lined,
		},
	),
	team(
		"usa-2023-baseball",
		"アメリカ（野球） 2023",
		"baseballNow",
		[white, navy, red],
		{
			blocks: "piping",
			blocksColour: red,
		},
	),
];

/** Whether the number is before as well: never, always, or only away from home. */
type Front = "none" | "side" | "away";
/** A club of Major League Baseball as it is at home in 2026: its colour, that round the figures, and the cap's crown and peak. */
const club = (
	id: string,
	label: string,
	[colour, edge, crown = colour, peak = crown]: [
		string,
		string?,
		string?,
		string?,
	],
	front: Front = "none",
	{ topColour = white, ...more }: More = {},
): Kit & { front: Front } => {
	const kit = team(
		`${id}-2026`,
		`${label} 2026`,
		"baseballNow",
		[topColour, colour, edge],
		{ numberFront: front === "side" ? "side" : "none", ...more },
	);
	const hair = { ...kit.hair, hatColour: crown, hatTrimColour: peak };
	return { ...kit, hair, front };
};
const piped = (blocksColour: string): More => ({
	blocks: "piping",
	blocksColour,
});
const brown = "#3a281d";
const gold = "#f2b52c";
const royal = "#134a8e";
const clubs = [
	club(
		"diamondbacks",
		"ダイヤモンドバックス",
		["#a71930", black, undefined, black],
		"none",
		{ topColour: cream, ...piped(black) },
	),
	club(
		"athletics",
		"アスレチックス",
		["#0b4034", gold, undefined, gold],
		"side",
	),
	club("braves", "ブレーブス", [navy, red, undefined, red], "none", piped(red)),
	club("orioles", "オリオールズ", ["#df4a12", black, black, "#df4a12"], "side"),
	club("red-sox", "レッドソックス", [red, navy, navy], "none", piped(red)),
	club("cubs", "カブス", ["#173f94"], "away", lined),
	club(
		"white-sox",
		"ホワイトソックス",
		[black, "#b9bec2", black],
		"side",
		lined,
	),
	club("reds", "レッズ", [red, black], "side", piped(red)),
	club("guardians", "ガーディアンズ", [red, navy, undefined, navy], "none", {
		blocks: "cuffRings",
		blocksColour: red,
	}),
	club("rockies", "ロッキーズ", [black, "#b9bec2", black], "side", {
		...lined,
		patternColour: "#3b3574",
	}),
	club("tigers", "タイガース", [navy], "away", piped(navy)),
	club("astros", "アストロズ", [navy, orange], "side"),
	club("royals", "ロイヤルズ", [royal], "side"),
	club("angels", "エンゼルス", ["#ba1526", navy], "side"),
	club("dodgers", "ドジャース", ["#1a5a9c"], "side", {
		numberFrontColour: red,
	}),
	club("marlins", "マーリンズ", [black, "#2fa4dc"]),
	club("brewers", "ブルワーズ", [navy, gold], "side", { topColour: cream }),
	club("twins", "ツインズ", [red, navy, navy], "side", {
		numberFrontColour: navy,
	}),
	club("mets", "メッツ", ["#173f8a", orange], "side", lined),
	club("yankees", "ヤンキース", [navy], "none", lined),
	club("phillies", "フィリーズ", ["#d81e30"], "none", lined),
	club("pirates", "パイレーツ", [black, gold], "side"),
	club("padres", "パドレス", [brown, gold], "none", lined),
	club("giants", "ジャイアンツ", [black, orange], "none", {
		topColour: cream,
		...piped(orange),
	}),
	club("mariners", "マリナーズ", [navy, teal], "away", piped(teal)),
	club(
		"cardinals",
		"カージナルス",
		["#c41e3a", navy, "#c41e3a"],
		"side",
		piped("#c41e3a"),
	),
	club("rays", "レイズ", [navy, "#8fbce6"], "none", piped("#8fbce6")),
	club("rangers", "レンジャーズ", ["#15418c", red]),
	club("blue-jays", "ブルージェイズ", [royal, navy]),
	club("nationals", "ナショナルズ", [navy, red, "#ab1020"], "away"),
];
/** The same club elsewhere: of grey cloth and without the fine stripes. */
const away = (
	{ name, label, costume, wear, hair }: Kit,
	front?: Front,
): Kit => ({
	name: `${name}-away`,
	label: `${label}（遠征）`,
	costume,
	wear: {
		...wear,
		topColour: grey,
		bottomColour: grey,
		pattern: "plain",
		bottomPattern: "plain",
		...(front === "away" && { numberFront: "side" }),
	},
	hair,
});
export const nines: Kit[] = [
	...remembered.flatMap((kit) => [kit, away(kit)]),
	...countries,
	...clubs.flatMap(({ front, ...kit }) => [kit, away(kit, front)]),
];
