/**
 * National football teams in their first colours: the forty-eight of the World Cup of 2026, and some that are
 * remembered. Only what a colour, a stripe or a band tells: no badge, flag, maker's sign or sponsor. Where the colours
 * are taken from, and which of the stockings are not told for that year, is in docs/players.md.
 */
import type { Four, Kit } from "./kits";
import type { Outfit } from "./outfit";

const white = "#f0eee7";
const black = "#25242a";
const navy = "#1f2a4d";
const blue = "#1f4fa8";
const royal = "#1d3f9c";
const sky = "#86bde6";
const red = "#c8202f";
const deep = "#a51d2c";
const maroon = "#7b1f3c";
const green = "#0b6b45";
const grass = "#168a4a";
const yellow = "#f4cb25";
const gold = "#e0ab2e";
const orange = "#ef6c23";

type More = Partial<Outfit>;
const stripes: More = { pattern: "broadUprights" };
/** One of a year: the number is before and behind, and the second colour is at the neck and the sleeves. */
const team =
	(costume: string, year: number | string, usual: More) =>
	(
		id: string,
		label: string,
		[shirt, second, shorts, socks]: Four,
		more: More = {},
	): Kit => ({
		name: `${id}-${year}`,
		label: `${label} ${year}`,
		costume: `sport.${costume}`,
		wear: {
			pattern: "plain",
			blocks: "trims",
			bottomBlocks: "none",
			topColour: shirt,
			blocksColour: second,
			patternColour: second,
			bottomColour: shorts,
			stockingsColour: socks,
			stockingsTrimColour: second,
			...usual,
			...more,
		},
	});

const now = team("footballNow", 2026, {
	top: "gameShirt",
	stockings: "plain",
	shoeColour: white,
	trimColour: black,
});
const nations2026: Kit[] = [
	now("mexico", "メキシコ", [green, white, white, red]),
	now("south-africa", "南アフリカ", [yellow, green, green, white]),
	now("south-korea", "韓国", [red, black, black, red]),
	now("czechia", "チェコ", [deep, white, navy, navy]),
	now("canada", "カナダ", [red, black, red, red], {
		blocks: "halves",
		blocksColour: deep,
	}),
	now("bosnia-and-herzegovina", "ボスニア・ヘルツェゴビナ", [
		royal,
		yellow,
		royal,
		royal,
	]),
	now("qatar", "カタール", [maroon, white, maroon, maroon]),
	now("switzerland", "スイス", [red, white, red, red]),
	now("brazil", "ブラジル", [yellow, grass, blue, white]),
	now("morocco", "モロッコ", [deep, green, green, deep]),
	now("haiti", "ハイチ", [royal, red, royal, royal]),
	now("scotland", "スコットランド", [navy, white, navy, navy]),
	now("usa", "アメリカ", [white, red, navy, white], {
		pattern: "hoops",
		blocksColour: navy,
	}),
	now("paraguay", "パラグアイ", [white, red, blue, white], {
		...stripes,
		blocksColour: blue,
	}),
	now("australia", "オーストラリア", [yellow, green, green, green]),
	now("turkiye", "トルコ", [red, deep, red, red], { blocks: "chestBand" }),
	now("germany", "ドイツ", [white, black, black, white]),
	now("curacao", "キュラソー", [royal, white, white, white]),
	now("ivory-coast", "コートジボワール", [orange, green, orange, orange]),
	now("ecuador", "エクアドル", [yellow, blue, blue, red]),
	now("netherlands", "オランダ", [orange, white, orange, orange]),
	now("japan", "日本", [royal, white, white, royal]),
	now("sweden", "スウェーデン", [yellow, blue, blue, yellow]),
	now("tunisia", "チュニジア", [red, white, white, red]),
	now("belgium", "ベルギー", [deep, gold, black, yellow]),
	now("egypt", "エジプト", [red, white, white, black]),
	now("iran", "イラン", [white, grass, white, white]),
	now("new-zealand", "ニュージーランド", [white, black, white, white]),
	now("spain", "スペイン", [red, yellow, navy, navy]),
	now("cape-verde", "カーボベルデ", [royal, red, royal, royal]),
	now("saudi-arabia", "サウジアラビア", [green, white, green, green]),
	now("uruguay", "ウルグアイ", [sky, black, black, black]),
	now("france", "フランス", [blue, white, white, red]),
	now("senegal", "セネガル", [white, grass, white, white], {
		blocks: "chestBand",
	}),
	now("iraq", "イラク", [green, white, green, green]),
	now("norway", "ノルウェー", [red, navy, white, navy]),
	now("argentina", "アルゼンチン", [white, sky, white, white], {
		...stripes,
		blocksColour: black,
	}),
	now("algeria", "アルジェリア", [white, green, white, white]),
	now("austria", "オーストリア", [red, white, black, red]),
	now("jordan", "ヨルダン", [white, red, white, white]),
	now("portugal", "ポルトガル", [deep, green, green, deep]),
	now("dr-congo", "コンゴ民主共和国", ["#3f9bd8", red, "#3f9bd8", "#3f9bd8"]),
	now("uzbekistan", "ウズベキスタン", [white, blue, white, white]),
	now("colombia", "コロンビア", [yellow, navy, navy, red]),
	now("england", "イングランド", [white, navy, white, white]),
	now("croatia", "クロアチア", [white, red, white, blue], {
		pattern: "checks",
		// (Four of them from the front to the middle of the back.)
		patternSize: 2.43,
		numberColour: navy,
	}),
	now("ghana", "ガーナ", [white, black, white, white]),
	now("panama", "パナマ", [red, white, red, red]),
];

const heavy = (year: number) =>
	team("footballHeavy", year, { stockings: "topBand", numberFront: "none" });
const cotton = (year: number) =>
	team("footballCotton", year, { top: "crewShirt", numberFront: "none" });
const tight = (year: number) =>
	team("footballTight", year, { stockings: "topBand", numberFront: "none" });
const wide = (year: number) =>
	team("footballWide", year, { numberFront: "middle" });
const later = (year: number) =>
	team("footballNow", year, { top: "gameShirt", trimColour: black });
/** Those of other years, and of the women's cup. */
const remembered: Kit[] = [
	heavy(1930)("uruguay", "ウルグアイ", [sky, white, navy, black]),
	heavy(1950)("brazil", "ブラジル", [white, blue, white, white]),
	cotton(1954)("hungary", "ハンガリー", [deep, white, white, green], {
		top: "wingShirt",
	}),
	cotton(1954)("germany", "西ドイツ", [white, black, black, black], {
		top: "wingShirt",
	}),
	cotton(1958)("brazil", "ブラジル", [yellow, grass, blue, white], {
		top: "tightShirt",
	}),
	cotton(1966)("england", "イングランド（赤）", [red, white, white, red], {
		top: "crewShirtLong",
	}),
	cotton(1970)("brazil", "ブラジル", [yellow, grass, blue, white]),
	tight(1970)("peru", "ペルー", [white, red, white, white], {
		top: "tightShirt",
		blocks: "sash",
	}),
	tight(1974)("netherlands", "オランダ", [orange, black, white, orange], {
		top: "wingShirt",
	}),
	tight(1974)("germany", "西ドイツ", [white, black, black, white], {
		top: "crewShirt",
	}),
	tight(1978)("argentina", "アルゼンチン", [white, sky, black, white], {
		...stripes,
		top: "tightShirt",
	}),
	tight(1982)("italy", "イタリア", ["#2b62b8", white, white, "#2b62b8"], {
		top: "wingShirt",
	}),
	tight(1986)("argentina", "アルゼンチン", [white, sky, black, white], {
		...stripes,
		top: "tightShirt",
	}),
	wide(1994)("brazil", "ブラジル", [yellow, grass, blue, white]),
	wide(1998)("france", "フランス", [royal, red, white, red], {
		blocks: "chestBand",
		bottomBlocks: "none",
	}),
	wide(1998)("japan", "日本", [royal, red, white, royal], {
		bottomBlocks: "sideBand",
	}),
	later(2002)("england", "イングランド", [white, red, navy, white], {
		blocks: "centreStripe",
	}),
	later(2002)("south-korea", "韓国", ["#dd3b45", blue, blue, "#dd3b45"], {
		top: "gameShirtV",
		blocks: "sides",
	}),
	later(2006)("italy", "イタリア", ["#2b62b8", navy, white, "#2b62b8"], {
		blocks: "sides",
	}),
	later(2010)("spain", "スペイン", [red, yellow, navy, navy]),
	later(2010)("ivory-coast", "コートジボワール", [orange, white, white, green]),
	later(2011)("japan-women", "日本女子", [royal, "#d94f70", white, royal]),
	later(2014)("brazil", "ブラジル", [yellow, grass, blue, white]),
	later(2018)("egypt", "エジプト", [red, white, white, black]),
	later(2018)("france", "フランス", [navy, white, white, red]),
	later(2018)("portugal", "ポルトガル", [deep, green, green, deep]),
	later(2019)("usa-women", "アメリカ女子", [white, navy, white, white]),
	later(2022)("argentina", "アルゼンチン", [white, sky, white, white], {
		...stripes,
		blocksColour: black,
	}),
	later(2022)("japan", "日本", [royal, white, white, royal]),
];
export const nations: Kit[] = [...nations2026, ...remembered];
