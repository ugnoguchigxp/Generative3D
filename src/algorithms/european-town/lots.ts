import { hash, randomOf } from "../random";
import { regions } from "./regions";
import { gates, onSite, portico, type Site } from "./index";

export function courtOf(width: number, wing: number) {
	if (
		!Number.isFinite(width) ||
		width < 10 ||
		!Number.isFinite(wing) ||
		wing < 4 ||
		wing > 6
	)
		throw new RangeError("court width ≥ 10, wing 4–6 m");
	const wings = width >= 2 * wing + 6 ? 2 : width >= wing + 6 ? 1 : 0;
	return {
		wings,
		clear: width - wings * wing,
		told: wings < 2 ? ["中庭の幅を6 m以上確保するため翼棟を減らした"] : [],
	};
}
/** In the street's frame, x follows the street, z is to its right. A front faces local +z. */
export type Lot = {
	id: string;
	key: number;
	x: number;
	y: number;
	z: number;
	turn: number;
	width: number;
	depth: number;
	floors: number;
	level: number;
	formed: number;
	built: number;
	refit?: number;
	tower?: boolean;
	garden?: boolean;
	role: "house" | "gate" | "gap" | "hall" | "wing" | "shop";
};
/** Dry rectangles, in the axes of the street. Cross passages run along the
 * street or at right angles to it. The roof of a side court is off the route. */
export function shelters(site: Site, lots: readonly Lot[]) {
	if (portico(site))
		return [
			{ from: site.from, to: site.to, left: -1.85, right: 1.75, up: 3.47 },
		];
	return lots
		.filter((l) => l.role === "gate")
		.map((l) => {
			const s = Math.round(Math.sin(l.turn)),
				c = Math.round(Math.cos(l.turn));
			const middle = site.from + l.x - (s * l.depth) / 2,
				side = l.z - (c * l.depth) / 2;
			const half = Math.min(l.width - 0.55, 3.78) / 2;
			const along = s ? l.depth / 2 : half,
				across = c ? l.depth / 2 : half;
			return {
				from: middle - along,
				to: middle + along,
				left: side - across,
				right: side + across,
				up: 3.83,
			};
		});
}
export function lotsOf(site: Site) {
	const { region, seen, district, from, to, key, left, right, bend } = site;
	const length = to - from;
	const lots: Lot[] = [],
		told: string[] = [];
	const pest = region === "budapest" && seen >= 1800;
	const date = pest ? 1800 : regions[region][1];
	const madrid = region === "madrid" && district === "square";
	const through = gates(site);
	const late = seen > date;
	const palace = region === "paris";
	const high =
		(pest && late) || (region === "vienna" && late && district === "avenue");
	const level = madrid
		? 3.35
		: palace
			? 4.1
			: portico(site)
				? 3.85
				: high
					? 3.65
					: 3.15;
	const base = madrid
		? late
			? 4
			: 6
		: high
			? 5
			: region === "london"
				? late
					? 4
					: 3
				: region === "budapest"
					? 2
					: region === "amsterdam"
						? 4
						: 3;
	function lot(
		id: string,
		x: number,
		z: number,
		turn: number,
		width: number,
		depth: number,
		role: Lot["role"] = "house",
		floors?: number,
	) {
		const k = hash(key, ...Array.from(id, (c) => c.charCodeAt(0)));
		const r = randomOf(k);
		const formed = date - 65,
			built = formed + 5 + Math.floor(r() * 55);
		const refit =
			late && (madrid || region !== "amsterdam" || r() > 0.26)
				? date + 1 + Math.floor(r() * (seen - date))
				: undefined;
		lots.push({
			id: site.id + "/" + id,
			key: k,
			x,
			y: onSite(site, from + x).y - site.y,
			z,
			turn,
			width,
			depth,
			role,
			floors:
				floors ??
				base + (madrid || region === "london" || high ? 0 : r() < 0.36 ? 1 : 0),
			level,
			formed,
			built,
			refit,
		});
	}
	if (bend) {
		// Short, rigid houses tangent to the bend. The inner row has less room at its backs.
		const n = Math.ceil(length / 8);
		for (const side of [-1, 1])
			for (let j = 0; j < n; j++) {
				const x = (length * (j + 0.5)) / n,
					a = bend * x;
				const z = side * (4.2 + 1.9 * randomOf(key, side, Math.floor(j / 2))()),
					depth = 7;
				const span = Math.min(1 - z * bend, 1 - (z + side * depth) * bend);
				lot(
					"bend" + side + "/" + j,
					Math.sin(a) * (1 / bend - z),
					(1 - Math.cos(a)) / bend + z * Math.cos(a),
					-a + (side === 1 ? Math.PI : 0),
					(2 * span * Math.tan((Math.abs(bend) * length) / (2 * n))) /
						Math.abs(bend) -
						0.08,
					depth,
					"house",
					Math.max(2, base + (side * bend < 0 ? 1 : -1)),
				);
			}
		return { lots, told };
	}
	const nominal =
		region === "amsterdam"
			? 5.6
			: region === "london"
				? 6.4
				: high || palace
					? 14
					: pest
						? 10
						: 8;
	function row(
		id: string,
		lo: number,
		hi: number,
		z: number,
		turn: number,
		depth: number,
		across = false,
	) {
		const rng = randomOf(key, hash(...Array.from(id, (c) => c.charCodeAt(0))));
		const n = Math.max(
			1,
			Math.round(
				(hi - lo) /
					(nominal * (madrid ? 1 : site.frontage) * (0.92 + 0.16 * rng())),
			),
		);
		const ratios = Array.from({ length: n }, () =>
			region === "london" || madrid ? 1 : 0.84 + 0.32 * rng(),
		);
		const sum = ratios.reduce((a, b) => a + b);
		// A recessed group interrupts the building line. Its shared garden or
		// paved forecourt stays inside the original parcels.
		const varied =
			!across &&
			!portico(site) &&
			(district === "row" || district === "lane" || district === "fork");
		const garden =
			varied &&
			region !== "london" &&
			district !== "fork" &&
			n >= 3 &&
			Math.sign(z) === site.open;
		const plots = n >= 6 && rng() > 0.38 ? 2 : 1;
		const start = 1 + Math.floor(rng() * (n - plots - 1));
		const phase = rng() * Math.PI * 2;
		const rhythm = 2 + Math.floor(3 * rng());
		let edge = lo;
		for (const [i, v] of ratios.entries()) {
			const w = ((hi - lo) * v) / sum;
			const mid = edge + w / 2;
			const corner = !across && district === "fork" && i === 0;
			const court = garden && i >= start && i < start + plots;
			const recess = court
				? 4.2
				: varied && region !== "london"
					? 0.64 * (1 + Math.sin(i * 1.03 + phase)) + 0.38 * rng()
					: 0;
			const height = varied
				? Math.max(
						2,
						base +
							(site.quarter === "homes" ? -1 : 0) +
							Math.round(
								1.16 * Math.sin(phase + Math.floor(i / rhythm) * 2.2),
							) +
							(court ? -1 : 0),
					)
				: undefined;
			lot(
				id + "/" + i,
				across ? z : mid,
				across ? mid : z + Math.sign(z) * recess,
				turn,
				w,
				depth - recess,
				corner || (district === "row" && i === 0) ? "shop" : "house",
				height,
			);
			if (court) lots.at(-1)!.garden = true;
			edge += w;
		}
	}
	if (madrid) {
		// Three entrances on each short side, two to the north, one to the south.
		for (const sign of [-1, 1]) {
			const end = sign === -1,
				x = end ? 8 : length - 8,
				turn = end ? Math.PI / 2 : -Math.PI / 2;
			const step = left * 0.62;
			let start = -left;
			for (const j of site.reference || key % 3 === 0 ? [-1, 0, 1] : [0]) {
				row("end" + sign + "/" + j, start, step * j - 2.4, x, turn, 8, true);
				lot(
					"via" + sign + "/" + j,
					x,
					step * j,
					turn,
					4.8,
					8,
					late || (!end && j === 0) ? "gate" : "gap",
					base,
				);
				start = step * j + 2.4;
			}
			row("end" + sign + "/last", start, right, x, turn, 8, true);
			start = 0;
			for (const u of end && (site.reference || key % 2 === 1)
				? [0.32, 0.68]
				: [0.52]) {
				const at = u * length,
					a = end ? 0 : Math.PI;
				row("side" + sign + "/" + u, start, at - 2.4, sign * left, a, 8);
				lot(
					"entry" + sign + "/" + u,
					at,
					sign * left,
					a,
					4.8,
					8,
					late || end ? "gate" : "gap",
					base,
				);
				// Each lateral exit opens onto a cross street. Its far wall is visible
				// through the arch, especially when the gate is the camera target.
				const returnWidth = Math.min(15.6, length * 0.29);
				lot(
					"opposite" + sign + "/" + u,
					at,
					sign * (left + 11.86),
					a,
					returnWidth,
					5,
					"hall",
					base,
				);
				start = at + 2.4;
			}
			row(
				"side" + sign + "/last",
				start,
				length,
				sign * left,
				end ? 0 : Math.PI,
				8,
			);
		}
	} else if (through.length) {
		for (const [j, g] of through.entries()) {
			const x = g.s - from;
			lot("pass" + j, x + 3, 0, Math.PI / 2, 4.4, 6, "gate", base);
			if (
				j === through.length - 1 &&
				((pest && late) || site.quarter === "civic")
			)
				lots.at(-1)!.tower = true;
			for (const sign of [-1, 1])
				lot(
					"end" + j + "/" + sign,
					x + 3,
					sign * 6.1,
					Math.PI / 2,
					7.8,
					6,
					"wing",
					base,
				);
		}
		const wing = 5,
			width = pest ? 14 + (key % 7) : 20;
		const court = courtOf(width, wing);
		if (pest && late) told.push(...court.told);
		for (let j = 1; j < through.length; j++)
			for (const side of [-1, 1]) {
				const lo = through[j - 1]!.s - from + 3,
					hi = through[j]!.s - from - 3;
				const full = !pest || (late && court.wings === 2);
				lot(
					"gallery" + j + "/" + side,
					(lo + hi) / 2,
					side * (side === 1 && !full ? width / 2 : width / 2 - wing),
					side === 1 ? Math.PI : 0,
					hi - lo,
					side === 1 && !full ? 1 : wing,
					"wing",
					!full && side === 1 ? 1 : base,
				);
			}
	} else {
		for (const side of [-1, 1]) {
			const turn = side === 1 ? Math.PI : 0,
				z = side === 1 ? right : -left;
			const depth = 10;
			if (
				district === "court" &&
				side === site.open &&
				(region === "paris" || region === "amsterdam")
			) {
				const w = Math.min(23, length * 0.65),
					x = length / 2 + (late ? 2 : 0);
				lot("court", x, z, turn, w, 4, "gate", 2);
				lot("manor", x, z + side * (late ? 18 : 14), turn, w, 8, "hall", base);
				for (const end of [-1, 1]) {
					lot(
						"court-wing" + end,
						x + end * (w / 2 - 2),
						z + side * 4,
						turn,
						4,
						late ? 14 : 10,
						"wing",
						2,
					);
				}
				row("before", 0, x - w / 2, z, turn, depth);
				row("after", x + w / 2, length, z, turn, depth);
			} else if (district === "fork") {
				const at = (0.38 + randomOf(key, side)() * 0.24) * length;
				row("short" + side, 0, at - 3, z, turn, depth);
				row("long" + side, at + 3, length, z, turn, depth);
				lot("across" + side, at, z + side * (depth + 7), turn, 17, 7, "hall");
			} else {
				const setback = region === "london" ? 2.4 : 0;
				// Turn the last plots towards the square. A narrower street beyond
				// would otherwise leave an open view past the gables to the map edge.
				const width = Math.abs(z);
				const end = width >= 7 && length > 27 ? 5 : 0;
				if (end) {
					const throat = Math.min(width * 0.55, 4.4);
					const frontage = width + setback + depth - throat;
					const count = Math.max(1, Math.round(frontage / 11));
					for (const sign of [-1, 1]) {
						for (let k = 0; k < count; k++) {
							lot(
								"return" + side + "/" + sign + "/" + k,
								sign < 0 ? end : length - end,
								side * (throat + (frontage * (k + 0.5)) / count),
								(-sign * Math.PI) / 2,
								frontage / count,
								end,
								"hall",
							);
							if (
								k === 0 &&
								sign === 1 &&
								side === site.open &&
								(district === "avenue" || district === "edge")
							)
								lots[lots.length - 1]!.tower = true;
						}
					}
				}
				row("row" + side, end, length - end, z + side * setback, turn, depth);
			}
		}
	}
	// A landmark belongs to a plot; never choose its location again at another LOD.
	if (site.reference) {
		const eligible = lots.filter(
			(l) => l.z < 0 && l.turn === 0 && l.role === "house" && l.width > 5,
		);
		for (const at of [0.38, 0.62]) {
			const chosen = eligible.sort(
				(a, b) => Math.abs(a.x - at * length) - Math.abs(b.x - at * length),
			)[0];
			if (chosen) chosen.tower = true;
		}
	} else if (
		(district === "edge" || district === "fork" || district === "square") &&
		(key % 4 === 1 || site.quarter === "civic")
	) {
		const eligible = lots.filter(
			(l) =>
				l.width > 5.2 && l.depth >= 6 && l.role !== "gate" && l.role !== "gap",
		);
		if (eligible.length) eligible[key % eligible.length]!.tower = true;
	}
	return { lots, told };
}
