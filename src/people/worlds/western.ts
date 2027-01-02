/** Costumes for a Western set at the end of the nineteenth century. */
import { c, kind } from "../wear-kind";
import { shirt } from "../wear-tops";
import { both, modernHair, type Set, type World } from "./world";

const ridingClothes: Set = {
	top: ["westernShirt"],
	over: [10, ["waistcoat"]],
	bottom: ["westernTrousers"],
	shoes: ["westernBoots"],
};

export const western: World = {
	name: "western",
	label: "西部劇",
	never: ["watch", "tights", "earrings"],
	unknown: modernHair.filter((name) => name !== "sidePart"),
	glasses: [0, ["round"]],
	garments: {
		top: [
			kind({
				name: "westernShirt",
				label: "ウエスタンシャツ",
				style: "work",
				top: { ...shirt, sleeveEase: 0.026 },
				tuck: true,
				details: ["placket", "buttons", "chestFlaps"],
				colours: c("cream", "blue", "stone", "rust", "sage"),
			}),
		],
		bottom: [
			kind({
				name: "westernTrousers",
				label: "西部劇の乗馬ズボン",
				style: "work",
				bottom: {
					shape: "trousers",
					top: 1.065,
					hem: 0.09,
					ease: 0.012,
					knee: 0.014,
					end: 0.014,
				},
				details: ["waistband", "fly", "slant", "beltLoops", "stitch"],
				colours: c("denim", "brown", "charcoal", "stone"),
			}),
		],
	},
	roles: [
		{
			name: "cowboy",
			label: "牧場の乗り手",
			ages: [18, 72],
			often: [6, 6],
			...both({ ...ridingClothes, patterns: ["plain", "gingham", "uprights"] }),
			hat: [10, ["cowboyHat"]],
			hatColours: c("camel", "sand", "brown", "stone"),
			necklace: [10, ["neckerchief"], ["neckerchief"]],
			overPatterns: ["plain"],
			bottomPatterns: ["plain", "denim"],
			colours: {
				over: c("brown", "camel", "olive", "charcoal"),
				waist: c("brown", "camel"),
			},
			waist: [10, ["holster"]],
		},
		{
			name: "sheriff",
			label: "保安官",
			ages: [25, 75],
			often: [1, 1],
			...both(ridingClothes),
			hat: [10, ["cowboyHat"]],
			hatColours: c("black", "charcoal", "brown"),
			mark: [10, ["sheriffStar"]],
			necklace: [6, ["bowTie"], ["bowTie"]],
			overPatterns: ["plain"],
			colours: {
				top: c("cream", "white", "stone"),
				over: c("charcoal", "navy", "black"),
				bottom: c("charcoal", "brown", "navy"),
				waist: c("brown", "black"),
			},
			waist: [10, ["holsteredSingleActionArmy"]],
		},
		{
			name: "townsfolk",
			label: "西部の町の住人",
			ages: [18, 90],
			often: [8, 8],
			women: {
				top: ["blouse", "bandShirt"],
				over: [7, ["waistcoat"]],
				bottom: ["longSkirt"],
				shoes: ["ankleBoots"],
				patterns: ["plain", "gingham", "uprights"],
			},
			men: {
				top: ["bandShirt", "shirtVest"],
				bottom: ["straight"],
				shoes: ["leather", "ankleBoots"],
				patterns: ["plain", "uprights"],
			},
			hat: [7, ["bowler", "strawHat"]],
			necklace: [5, ["neckerchief"], ["bowTie", "neckerchief"]],
		},
	],
};
