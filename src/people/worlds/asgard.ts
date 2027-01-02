/** Theatrical dress for the Norse myths, cut on the same bodies as the settlers' wool. */
import { kind } from "../wear-kind";
import { norse } from "./norse";
import {
	both,
	gold,
	modernHair,
	type Role,
	type Set,
	type World,
} from "./world";

const tunic = norse.garments!.top!.find((it) => it.name === "norseTunic")!;
const dress = norse.garments!.top!.find((it) => it.name === "strapDress")!;
const court = ["#315979", "#235956", "#923e3a", "#664061", "#597346"];
const iron = ["#536374", "#6a7174", "#444955"];
const linen = ["#dfcfa5", "#b9c3bf", "#ceb68b"];
const tops = [
	kind({
		...tunic,
		name: "hallTunic",
		label: "菱織りの裾の上衣",
		details: [...tunic.details, "wovenDiamonds"],
		colours: court,
	}),
	kind({
		...tunic,
		name: "mailShirt",
		label: "鉄の輪を連ねた鎖帷子",
		top: { ...tunic.top!, ease: 0.032, flare: 0.115, sleeve: 1.6, gathers: 3 },
		details: ["ringMail", "girt", "keyhole", "edged"],
		colours: iron,
	}),
	kind({
		...dress,
		name: "beadedGown",
		label: "玉飾りと菱織りの長衣",
		details: ["strapped", "wovenDiamonds"],
		colours: court,
	}),
	kind({
		...dress,
		name: "helGown",
		label: "明暗に分けた冥府の長衣",
		details: ["strapped", "twoPanels", "wovenDiamonds"],
		colours: ["#34314b", "#2e4352"],
	}),
];
const foot = { shoes: ["turnshoes"] };
const short = (top: string): Set => ({
	...foot,
	top: [top],
	bottom: ["norseTrousers"],
	wraps: [10, ["wound"]],
});
const long = (top: string): Set => ({ ...foot, top: [top], bottom: ["none"] });
const hall = short("hallTunic");
const gown = long("beadedGown");
const armed = short("mailShirt");
const cloak: Role["shoulders"] = [10, ["pinnedCloak"]];
const helmet: Role["hat"] = [10, ["nasalHelm"]];
const crown: Role["hat"] = [10, ["asgardDiadem"]];
const patch: Role["glasses"] = [10, ["eyePatch"]];
const roles: Role[] = [
	{
		name: "wanderer",
		label: "オーディンの旅装",
		ages: [55, 85],
		often: [0, 1],
		men: hall,
		hat: [10, ["wayfarerHat"]],
		hatColours: ["#323e52"],
		glasses: patch,
		shoulders: [10, ["cloak"]],
		colours: { top: ["#566270"], shoulders: ["#304666"] },
		beard: [10, ["longFull"]],
		hairColour: "white",
	},
	{
		name: "highSeat",
		label: "オーディンの高座の正装",
		ages: [55, 85],
		often: [0, 1],
		men: hall,
		glasses: patch,
		shoulders: cloak,
		colours: { top: ["#233c5e"], trim: gold, shoulders: ["#723d38"] },
		beard: [10, ["longFull"]],
		hairColour: "white",
	},
	{
		name: "warLord",
		label: "オーディンの戦装束",
		ages: [55, 85],
		often: [0, 1],
		men: armed,
		glasses: patch,
		hat: helmet,
		hatColours: gold,
		shoulders: [10, ["cloak"]],
		beard: [10, ["longFull"]],
		hairColour: "white",
	},
	{
		name: "court",
		label: "神々の広間の礼装",
		ages: [18, 85],
		often: [6, 6],
		men: hall,
		women: gown,
		shoulders: [5, ["cloak"]],
	},
	{
		name: "queen",
		label: "女神の冠と長衣",
		ages: [18, 85],
		often: [3, 0],
		women: gown,
		hat: crown,
		hatColours: gold,
		shoulders: [10, ["cloak"]],
	},
	{
		name: "underworld",
		label: "冥府を治めるヘルの衣",
		ages: [18, 85],
		often: [1, 0],
		women: long("helGown"),
		hat: crown,
		hatColours: ["#8e9ba9"],
		colours: { trim: ["#b1b4bf"] },
	},
	{
		name: "warrior",
		label: "鎖帷子の戦士",
		ages: [18, 70],
		often: [2, 6],
		...both(armed),
		hat: helmet,
		hatColours: iron,
		belt: ["knife"],
	},
	{
		name: "valkyrie",
		label: "戦乙女の兜と外套",
		ages: [18, 60],
		often: [4, 0],
		women: armed,
		hat: helmet,
		hatColours: gold,
		shoulders: [10, ["cloak"]],
		colours: { shoulders: ["#852f39", "#235965"], trim: gold },
	},
	{
		name: "hunter",
		label: "狩人の脚絆と外套",
		ages: [18, 75],
		often: [3, 3],
		...both(hall),
		shoulders: cloak,
		belt: ["knife"],
		colours: { top: ["#465943", "#5b6b75"], shoulders: ["#a7b3b2", "#5c5040"] },
	},
	{
		name: "smith",
		label: "鍛冶師の胸当て前掛け",
		ages: [18, 80],
		often: [2, 3],
		...both(hall),
		waist: [10, ["bibApron"]],
		colours: { waist: ["#64402f", "#472e29"] },
		belt: false,
	},
	{
		name: "norn",
		label: "運命の女神の長衣",
		ages: [18, 85],
		often: [3, 0],
		women: gown,
		colours: { top: ["#535472", "#487874", "#946046"], trim: linen },
		hairs: { women: ["braid", "lowTail", "bun"] },
	},
	{
		name: "runner",
		label: "使者の軽装",
		ages: [18, 70],
		often: [4, 4],
		...both(hall),
		measures: { hemLong: [-0.8, -0.3] },
	},
	{
		name: "jotun",
		label: "巨人の館の装束",
		ages: [18, 85],
		often: [4, 4],
		men: hall,
		women: gown,
		shoulders: cloak,
		colours: {
			top: ["#474955", "#655549", "#454740"],
			shoulders: ["#392e2a", "#4f626b"],
		},
	},
];

export const asgard: World = {
	name: "asgard",
	label: "北欧神話の神々と英雄",
	garments: { top: tops },
	blend: "northEuropean",
	leathers: norse.leathers,
	unknown: modernHair,
	never: ["watch", "earrings", "tights", "necklace"],
	glasses: [0, ["none"]],
	roles: roles.map((role) => ({
		belt: ["brown"],
		shoeTies: ["toggles", "thong"],
		bottomPatterns: ["plain"],
		hairs: {
			men: ["waves", "backWaves", "longWaves", "lowTail"],
			women: ["longWaves", "braid", "looseBun", "lowTail"],
		},
		beard: [6, ["trimmed", "full", "stubble"]],
		...role,
		colours: {
			bottom: ["#453b32", "#484951"],
			trim: linen,
			wraps: ["#938069", "#65615d"],
			shoulders: court,
			...role.colours,
		},
	})),
};
