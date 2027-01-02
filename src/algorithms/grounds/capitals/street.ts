import { lanesOf, buildLanes } from "./lanes";
import { hash } from "../../random";
import { sides } from "../han-market";
import { dye } from "../han-market/kit";
import { load } from "../han-market/work";
import { well } from "../han-market/court";
import { floor, span, type Capital, type Road } from "./index";
import { frontage, stupaCourt } from "./site";
import { curtain, mainGate, ward, wardGate } from "./fort";
import { banks, bridge, dock, hoist, junk, sluice } from "./canal";
import { archway, counter } from "./shops";
import { grass, saddle, shrine } from "./steppe";
import { brick, earth, hall, indigo, pagoda, palace, pennant } from "./timber";

/** Positive block numbers run north. Boundaries lie halfway between centres. */
export const blockLength = 64;
const end = blockLength / 2;
export function blockAt(z: number) {
	if (!Number.isFinite(z) || Math.abs(z) > Number.MAX_SAFE_INTEGER - 1024)
		throw new RangeError("通りの位置を確認してください");
	return Math.floor((end - z) / blockLength);
}
export const neighbourhoods = {
	gate: "城門前",
	temple: "門前と仏塔",
	palace: "御殿前",
	ward: "坊門と並木",
	bridge: "運河の橋",
	market: "商店街",
	lane: "屋敷町",
	camp: "幕舎の道",
	fair: "交易市",
	arch: "楼門の辻",
};
type Kind = keyof typeof neighbourhoods;
function kindAt(p: Capital, n: number): Kind {
	const { city } = p.values;
	// The major crossings have quieter streets between them. Each can be found without visiting its predecessors.
	if ((n + 2) % 16 === 0) return "gate";
	const key = hash(p.seed, n, 82);
	if (n % 4 === 0) {
		if (p.water) return "bridge";
		if (city === "shangdu") return n % 8 === 0 ? "camp" : "palace";
		if (city === "changan") return n % 8 === 0 ? "temple" : "palace";
		return n % 8 === 0 ? "arch" : "temple";
	}
	if (city === "shangdu") return n % 2 === 0 || key % 3 ? "fair" : "camp";
	if (city === "changan") return n % 2 === 0 ? "market" : "ward";
	if (n % 4 === 2 || n % 4 === -2) {
		if (city === "kaifeng") return "arch";
		return key % 2 ? "temple" : "lane";
	}
	return key % 4 === 0 ? "lane" : "market";
}

/** Cheap enough for checking a footfall without constructing any meshes. */
export function streetPlan(p: Capital, n: number) {
	const kind = kindAt(p, n),
		water = kind === "bridge";
	const wide =
		kind === "ward" || (kind === "temple" && p.values.city === "changan");
	const w = wide ? p.h + 7 : p.h - 2;
	const throat = water
		? span + 0.27
		: kind === "gate"
			? 6
			: kind === "arch"
				? 2
				: 0;
	const routes: Road[] = [
		[-w, -end, w, -throat],
		[-w, throat, w, end],
	];
	if (throat) {
		const gap = kind === "gate" ? 1.55 : 2.5;
		routes.push([-gap, -throat, gap, throat]);
	}
	const junction = lanesOf(p, n);
	if (junction) routes.push(...junction.roads);
	else if (water) {
		for (const i of sides) routes.push([-44, 14 * i - 1.7, 44, 14 * i + 1.7]);
	} else if (kind === "arch") {
		for (const i of sides) routes.push([-29, 3.3 * i - 1, 29, 3.3 * i + 1]);
	} else if (kind !== "gate") {
		const side =
			kind === "palace" ? 13 : kind === "camp" || kind === "fair" ? 22 : 26;
		routes.push([-side, -1.55, side, 1.55]);
	}
	return { kind, water, values: p.values, routes, junction };
}
export function streetFloor(p: Capital, x: number, z: number) {
	const n = blockAt(z);
	return floor(streetPlan(p, n), x, z + n * blockLength);
}

const quarter = Math.PI / 2;
export function streetBlock(p: Capital, n: number) {
	const plan = streetPlan(p, n);
	const {
		kind,
		values: { city },
	} = plan;
	const { h } = p;
	const ming = city === "nanjing",
		tang = city === "changan",
		steppe = city === "shangdu",
		port = city === "dadu";
	const layout = frontage(hash(p.seed, n, 517), ming);
	const { all, trees, houses, rand, put, tree, row, courts, tent } = layout;
	const flip = rand() < 0.5 ? -1 : 1;
	if (plan.water) {
		put("canal", 0, 0, 0, (k) => banks(k, false, end));
		put(port ? "marble" : "rainbow", 0, 0, 0, (k) => bridge(k, port));
		if (port) put("sluice", 56, 0, 0, sluice);
		for (const i of sides) {
			const x = i * (18 + Math.floor(rand() * 11));
			for (const s of sides) {
				const dir = s > 0 ? Math.PI : 0;
				const boat = x + i * (s > 0 ? 9 : 0);
				put("dock", boat, s * 10, dir, dock);
				put("junk/" + (s === i), boat, s * 4.38, s < 0 ? Math.PI : 0, (k) =>
					junk(k, s === i),
				);
				if (s === i) put("hoist", boat, s * 10.45, dir, hoist);
				row(i * 39, 18 * s, dir, 52, port && i === flip);
				row(i * h, 26 * s, -i * quarter, 12, port && s < 0);
				tree(i * 10.6, 18 * s);
				tree(i * 44, 11 * s);
			}
		}
		return { ...plan, all, trees, houses };
	}

	const base = steppe ? 60 : ming ? 62 : tang ? 63 : 64;
	if (plan.junction) {
		buildLanes(
			p,
			layout,
			plan.junction,
			base,
			end,
			kind === "lane" || kind === "camp",
		);
		return { ...plan, all, trees, houses };
	}
	put("road/" + base, 0, 0, 0, (k) =>
		k.block(
			dye(p.water ? 0xb19977 : 0xc5aa83, "earth", base),
			0,
			-1.1,
			0,
			1140,
			2.2,
			blockLength,
		),
	);
	if (kind === "gate") {
		put("gate/" + city, 0, 0, 0, (k) => mainGate(k, p));
		const width = tang ? 37 : ming ? 31 : 22;
		for (const s of sides) {
			put("wing/" + city, s * (60 + width / 4), 0, 0, (k) =>
				curtain(k, 120 - width / 2, 5.8, ming ? 9 : 6.54, ming ? brick : earth),
			);
			for (const i of sides) {
				tree(s * (h + 2), i * 14);
				tree(s * (h + 4), i * 27);
				put("guard/" + steppe, s * 22, i * 19, -s * quarter, (k) =>
					hall(k, 3, 5, steppe),
				);
				put("flag", s * (h + 1), i * 8, 0, (k) => pennant(k, 5.6, indigo));
			}
		}
		return { ...plan, all, trees, houses };
	}
	if (kind === "arch")
		put(ming ? "pailou" : "wineArch", 0, 0, 0, (k) => archway(k, ming));
	for (const s of sides) {
		const dir = -s * quarter;
		if (kind === "camp" || kind === "fair") {
			for (const i of sides) {
				for (const j of [0, 1, 2, 3]) {
					const style = Math.floor(rand() * 3);
					const x = j === 0 ? h + 6.8 : 13 + 16 * j + rand() * 3;
					for (const z of [10, 24]) {
						if (kind === "fair" && j === 0) continue;
						tent(
							x * s,
							(z + rand() * 1.4) * i,
							dir + (rand() - 0.5) * 1.36,
							style,
						);
					}
				}
				if (kind === "fair") {
					const trade = Math.floor(rand() * 4);
					put("pavilion", s * (h + 4), i * 16, dir, (k) => hall(k, 3, 5, true));
					put("counter/" + trade, s * h, i * 16, dir, (k) => counter(k, trade));
					put("cargoStack", s * h, i * 19, dir, (k) => {
						load(k);
						load(k.local(0, 0.723, 0));
					});
				}
				put("flag", s * (h + 0.68), i * 6, dir, (k) => pennant(k, 5.6, indigo));
				put("saddle", s * (h + 0.5), i * 21, dir, saddle);
			}
			for (let j = 0; j < 78; j++)
				put(
					"grass",
					s * (h + rand() * 73),
					rand() * blockLength - end,
					rand() * 6,
					grass,
				);
			continue;
		}
		if (kind === "palace") {
			put("courtHall/" + steppe, s * 28, 0, dir, (k) => palace(k, steppe));
			put("lamps", s * 12, 0, dir, stupaCourt);
			for (const i of sides)
				for (const x of [h + 2, 16, 28, 40]) tree(x * s, 24 * i);
		} else if (kind === "temple") {
			const x = tang ? h + 12 : h + 4;
			put("wardGate", s * x, 0, dir, wardGate);
			for (const i of sides) {
				put("ward/29", s * x, i * 17.5, dir, (k) => ward(k, 29));
				for (const z of [8, 19, 29]) tree(s * (x - 2), i * z);
			}
			put("lamps", s * 25, 0, dir, stupaCourt);
			if (s === flip) {
				put("sanctuary/" + port, 38 * s, 0, dir, (k) => hall(k, 5, 8, port));
				for (const i of sides)
					put("tower/5", 29 * s, 19 * i, dir, (k) => pagoda(k, 5));
			} else {
				if (port) put("stupa", s * 35, 0, dir, shrine);
				else put("tower/7", s * 35, 0, dir, (k) => pagoda(k, 7));
			}
		} else {
			const gap = kind === "arch" ? 6 : 4;
			for (const i of sides) {
				const length = end - gap - (rand() < 0.48 ? 2 : 0);
				const home = kind === "lane" || (port && s === flip && i < 0);
				row(
					s * (h + (tang ? 2 : 0)),
					i * (gap + length / 2),
					dir,
					length,
					home,
				);
				tree(s * (h + 2.5), i * (gap - 1));
				row(s * 26, i * (gap + 1), i > 0 ? Math.PI : 0, 20, home);
				courts([s * 27], [i * 22]);
			}
			put("well", s * 35, 0, dir, well);
		}
		courts([56 * s, 74 * s], [-21, 0, 21]);
	}
	return { ...plan, all, trees, houses };
}
