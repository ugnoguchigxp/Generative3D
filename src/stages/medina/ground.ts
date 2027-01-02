import {
	district,
	landmarkOf,
	type Address,
	type Block,
	type Court,
	type World,
	type Landmark,
} from "../../algorithms/medina/district";
import type { At } from "../../algorithms/medina/ground";
import { walkable } from "../../algorithms/medina/walk";

export const sets = {
	court: "中庭",
	gate: "門",
	study: "書斎",
	market: "市場",
	lane: "路地",
	gallery: "回廊",
	academy: "学院",
	observatory: "観測施設",
	hospital: "病院",
	workshop: "工房",
	darkroom: "暗室",
} as const;
export type Kind = keyof typeof sets;
export type Site = { at: Address; plot: string; part: Kind };
export type Spot = { site: Site; centre: At; court?: Court };
export function sites(b: Block) {
	const out: Spot[] = [];
	function add(part: Kind, centre: At, court?: Court) {
		out.push({
			site: { at: b.at, plot: court?.name ?? part, part },
			centre,
			court,
		});
	}
	for (const c of b.courts) {
		const [l, , r, h] = c.box;
		add("court", [c.x, c.z], c);
		add("gate", [c.gate, h - 2], c);
		add("gallery", [l + 4.12, c.z], c);
		add("study", [r - 4.2, c.z], c);
		if (c.landmark)
			add(
				c.landmark,
				c.landmark === "darkroom" ? [r - 4.2, c.z] : [c.x, c.z],
				c,
			);
	}
	add("market", b.market);
	add("lane", b.lane);
	return out;
}
// References apply to a single landmark. Every surrounding street is a staging choice.
const references = {
	academy: {
		source: "https://www.archnet.org/sites/2123",
		basis: "現存建築",
		subject: "学院の門と中庭",
	},
	samarkand: {
		source:
			"https://web.astronomicalheritage.net/show-entity?identity=30&idsubentity=1",
		basis: "遺構",
		subject: "半径約40 mの観測器",
	},
	maragha: {
		source:
			"https://web.astronomicalheritage.net/index.php/show-entity?identity=29&idsubentity=1&tmpl=system",
		basis: "遺構",
		subject: "観測施設の所在。円環の形は演出用",
	},
	upper: {
		source:
			"https://dspace.library.uvic.ca/bitstreams/301989e6-050c-4ef3-a46c-090cddd4ecd1/download#page=59",
		basis: "同時代の類例",
		subject: "宮殿の庭。工房の配置は演出用",
	},
	damascus: {
		source: "https://next.archnet.org/sites/3548",
		basis: "同時代の類例",
		subject: "病院の中庭と池",
	},
	cairo: {
		source: "https://www.archnet.org/sites/1551",
		basis: "同時代の類例",
		subject: "病院のある複合施設",
	},
	fatimid: {
		source: "https://next.archnet.org/sites/2316",
		basis: "同時代の類例",
		subject: "中庭の回廊。暗室は演出用",
	},
} as const;
export function evidence(w: World, site: Site) {
	const landmark = landmarkOf(w.profile, site.at);
	if (!landmark || site.plot !== "yard/0") return;
	const key = landmark === "academy" ? "academy" : w.profile;
	if (key === "yazd" || key === "sanaa" || key === "jeddah") return;
	return { ...references[key], extent: "道順・間取り・装飾は演出上の補完" };
}
export function siteOf(w: World, site: Site) {
	const b = district(w, site.at);
	const match = sites(b).find(
		(p) => p.site.part === site.part && p.site.plot === site.plot,
	);
	if (!match || !walkable(b, match.centre))
		throw new RangeError("この番地に指定した舞台はありません");
	return { block: b, ...match };
}
export const landmarks: Landmark[] = [
	"academy",
	"observatory",
	"hospital",
	"workshop",
	"darkroom",
];
