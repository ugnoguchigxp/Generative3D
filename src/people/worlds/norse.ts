/**
 * The north about the year 1000: Iceland, Greenland and the ships between them. Few clothes of that time are whole;
 * what each piece follows, and what is guessed, stands in ../README.md.
 */
import { type Kind, kind } from "../wear-kind";
import { modernHair, type World } from "./world";

/** Wool in the dull colours of plants, and as dark as some sheep are. */
const wool = [
	"#82715a",
	"#6f6a4e",
	"#74604a",
	"#62694e",
	"#40626a",
	"#6b6560",
	"#967345",
	"#5a5246",
];
/** What is worn on the legs. */
const dark = ["#5a5246", "#4f4a45", "#544d46", "#6b5d4c", "#5f574a", "#4d4a4c"];
const reds = ["#714b3e", "#8b6257", "#7a5550"];
const linen = ["#c9bfa6", "#bdb197", "#aca086"];
/** Wool as it comes from the sheep. */
const undyed = ["#8a8068", "#7d7463", "#6f6a5c", "#978a70", "#5f5a50"];
const bands = ["#b0945c", "#8f5a48", "#aca086", "#5f6f72"];
const tops: Kind[] = [
	kind({
		name: "norseTunic",
		label: "革帯で締める膝丈の上衣",
		under: true,
		measured: true,
		top: {
			hem: 0.56,
			ease: 0.021,
			loose: 0.9,
			flare: 0.17,
			gored: true,
			neck: "crew",
			collar: "none",
			sleeve: 1.97,
			sleeveEase: 0.014,
			cuff: "plain",
			waist: 1.06,
			gathers: 7,
		},
		details: ["girt", "keyhole", "edged"],
		colours: [...wool, ...reds],
	}),
	kind({
		name: "strapDress",
		label: "肩ひもで吊る長い服と麻の下着",
		sex: -1,
		dress: true,
		under: true,
		measured: true,
		top: {
			hem: 0.09,
			ease: 0.014,
			loose: 0.92,
			flare: 0.13,
			gored: true,
			neck: "crew",
			collar: "none",
			sleeve: 1.96,
			sleeveEase: 0.017,
			cuff: "plain",
		},
		details: ["strapped"],
		colours: [...wool, ...reds],
	}),
];
const bottoms: Kind[] = [
	kind({
		name: "norseTrousers",
		label: "手縫いの細い毛織のズボン",
		bottom: {
			shape: "trousers",
			top: 1.04,
			hem: 0.1,
			ease: 0.015,
			knee: 0.0115,
			end: 0.011,
		},
		details: ["seamless", "homespun"],
		colours: dark,
	}),
];

const tiedBack = ["braid", "lowTail", "looseBun", "longWaves"];
const men = ["longWaves", "lowTail", "backWaves", "waves", "mediumWaves"];
const shod = { bottom: ["norseTrousers"], shoes: ["turnshoes"] };
export const norse: World = {
	name: "norse",
	label: "千年ごろの北欧",
	garments: { top: tops, bottom: bottoms },
	leathers: ["#6b4d38", "#7a5a40", "#54402f", "#4a3a30"],
	never: ["glasses", "watch", "tights", "earrings"],
	blend: "northEuropean",
	unknown: modernHair,
	roles: [
		{
			name: "farmer",
			label: "農場の人",
			ages: [18, 80],
			often: [10, 6],
			women: {
				top: ["strapDress"],
				bottom: ["none"],
				shoes: ["turnshoes"],
				hat: [5, ["kerchief"]],
				colours: { trim: linen },
			},
			men: { ...shod, top: ["norseTunic"], wraps: [6, ["wound"]] },
			hatColours: linen,
			hairs: { women: tiedBack, men },
			beard: [7, ["full", "trimmed", "stubble"]],
			belt: ["knife", "brown"],
			necklace: [0, [], []],
			colours: { bottom: dark, trim: bands, wraps: undyed },
			shoeTies: ["toggles", "thong"],
			measures: {
				hemLong: [-0.3, 0.4],
				bandWide: [0, 0.4],
				shoeHigh: [0.3, 0.7],
				shoeToe: [0, 0.5],
				wrapsHigh: [0.6, 1],
				wrapsWide: [0.3, 0.8],
			},
		},
		{
			name: "sailor",
			label: "船乗り",
			ages: [18, 65],
			often: [0, 6],
			men: { ...shod, top: ["norseTunic"], wraps: [8, ["wound"]] },
			hairs: { men },
			beard: [7, ["trimmed", "stubble", "full"]],
			belt: ["knife"],
			necklace: [0, [], []],
			colours: { bottom: dark, trim: bands, wraps: undyed },
			shoeTies: ["toggles", "thong"],
			// Shorter, to climb about in.
			measures: {
				hemLong: [-0.9, 0],
				hemWide: [-0.3, 0.3],
				bandWide: [0, 0.3],
				shoeHigh: [0.4, 0.8],
				shoeToe: [0, 0.4],
				wrapsHigh: [0.6, 1],
				wrapsWide: [0.3, 0.8],
			},
		},
		{
			name: "chief",
			label: "首長の家の人",
			ages: [25, 80],
			often: [2, 2],
			shoulders: [8, ["pinnedCloak"]],
			women: {
				top: ["strapDress"],
				bottom: ["none"],
				shoes: ["turnshoes"],
				colours: { trim: linen },
			},
			men: { ...shod, top: ["norseTunic"], wraps: [5, ["wound"]] },
			hairs: { women: tiedBack, men },
			beard: [9, ["full", "trimmed", "longFull"]],
			belt: ["knife", "black"],
			necklace: [0, [], []],
			colours: {
				bottom: dark,
				trim: bands,
				wraps: undyed,
				shoulders: ["#4a4f58", "#5d4240", "#4a5548", "#3f4a5c"],
			},
			shoeTies: ["toggles"],
			measures: {
				hemLong: [0, 0.7],
				hemWide: [0, 0.6],
				bandWide: [0.6, 1],
				shoeHigh: [0.5, 0.9],
				shoeToe: [0.3, 0.8],
				wrapsHigh: [0.7, 1],
				wrapsWide: [0.3, 0.7],
			},
		},
	],
};
