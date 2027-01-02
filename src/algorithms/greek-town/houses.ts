import { counted } from "../limits";
import type { District } from "./districts";
import { streetHouse } from "./streets";
import { houseShop } from "./market";
import { courtyard } from "./joinery";
import { frame, sheet, toned, type Of } from "../house/pieces";
import {
	base,
	blue,
	clay,
	cream,
	dark,
	red,
	stone,
	surface,
	wood,
	workshop,
	type Yard,
} from "./build";
import {
	depth,
	fitting,
	frontage,
	stoopsOf,
	type GreekTown,
	type Home,
} from "./plan";

function dwelling(yard: Yard, h: Home) {
	const { box, details, slope, props } = yard;
	const {
		plot: { x, z },
		court,
		entry,
		open,
		north,
		upper,
		tiled,
	} = h;
	const right = court.x + court.wide,
		end = court.z + court.deep;
	const wash = surface(
		"plaster",
		toned([0.881, 0.78, 0.635], 0.88 + h.wash * 0.18),
	);
	const tile = surface("clay", toned(clay.tint, 0.835 + h.tile * 0.27));
	const eaves = upper ? 5.66 : 3.12;
	const colour = h.wash < 0.47 ? "blue" : "red";
	const trim = colour === "blue" ? blue : red;
	const foot = surface("rubble", toned(base.tint, 0.92 + 0.14 * h.tile));
	if (h.lot % 2 === 1 || h.open)
		details.push({
			piece: "drying",
			colour,
			x: x + (north ? 8.01 : 12.161),
			z: entry[1],
			y: 0,
			turn: north ? Math.PI : 0,
		});
	// Wall length along X unless it runs down the side. Stone sill under a thin coat of lime.
	function wall(a: number, b: number, l: number, height: number, side = false) {
		const strip = (m: Of, y: number, t: number, extra = 0) =>
			box(
				m,
				a - (side ? extra : 0),
				y,
				b - (side ? 0 : extra),
				side ? 0.24 + 2 * extra : l,
				t,
				side ? l : 0.24 + 2 * extra,
			);
		strip(foot, 0, 0.49, 0.028);
		strip(wash, 0.49, height - 0.49);
		strip(red, 0.5, 0.052, 0.012);
	}
	function front(
		a: number,
		l: number,
		b: number,
		height: number,
		face: number,
		door?: number,
		opened = false,
	) {
		if (door === undefined) wall(a, b, l, height);
		else {
			wall(a, b, door - 0.93 - a, height);
			wall(door + 0.93, b, a + l - door - 0.93, height);
			box(wash, door - 0.93, 2.31, b, 1.86, height - 2.31, 0.24);
			const out = b + (face === 1 ? 0.24 : 0);
			details.push({
				piece: opened ? "gate" : "door",
				colour,
				x: door,
				y: 0,
				z: out,
				turn: face === 1 ? 0 : Math.PI,
			});
			const plank = (
				m: Of,
				start: number,
				y: number,
				w: number,
				t: number,
				d: number,
			) => box(m, start, y, out - (face < 0 ? d : 0), w, t, d);
			for (const s of [-1, 1])
				plank(wood, door + s * 0.91 - 0.07, 0, 0.14, 2.36, 0.09);
			plank(wood, door - 1.13, 2.28, 2.26, 0.19, 0.15);
			plank(stone, door - 1.19, 2.47, 2.38, 0.09, 0.21);
			if (opened) {
				// The two leaves fold inside against the passage walls.
				for (const s of [-1, 1])
					box(
						dark,
						door + s * 0.91 - 0.035,
						0,
						b + (face > 0 ? -0.81 : 0.22),
						0.07,
						2.27,
						0.83,
					);
			} else {
				for (let i = 0; i < 8; i++)
					box(
						i % 3 === 1 ? dark : wood,
						door - 0.93 + i * 0.2325,
						0,
						b + 0.06,
						0.2325,
						2.31,
						0.1,
					);
				for (const v of [0.3, 1.92])
					box(dark, door - 0.93, v, b + 0.025, 1.86, 0.125, 0.18);
			}
		}
	}
	const highWindow = (mid: number, b: number, y: number, face: number) => {
		details.push({
			piece: "shutter",
			colour: y > 3 ? colour : "wood",
			x: mid,
			y,
			z: b + (face > 0 ? 0.24 : 0),
			turn: face > 0 ? 0 : Math.PI,
		});
	};
	const x0 = x + 0.14,
		wide = frontage - 0.28;
	front(x0, wide, z, eaves, -1, north ? entry[0] : undefined, north && open);
	front(
		x0,
		wide,
		z + depth - 0.24,
		3.12,
		1,
		north ? undefined : entry[0],
		!north && open,
	);
	for (const [i, offset] of [4.38, 10.52, 14.56].entries()) {
		if (i === 0 || i === 2) highWindow(x + offset, z, 1.95, -1);
		if (upper) highWindow(x + offset, z, 4.05, -1);
		if (!north && Math.abs(entry[0] - x - offset) > 2)
			highWindow(x + offset, z + depth - 0.24, 1.87, 1);
	}
	// All courts are south of the pastas. North entries pass down the west wing.
	front(
		court.x,
		right - court.x,
		z + 5.42,
		3.12,
		1,
		court.x + court.wide * 0.58,
	);
	if (upper) {
		box(wash, x0, 3.12, z + 7.78, wide, eaves - 3.12, 0.26);
		for (const offset of [2.8, 7.25, 11, 14.35])
			highWindow(x + offset, z + 7.8, 4.12, 1);
	}
	const west = court.x - 0.24;
	if (north && open) {
		wall(west, z + 0.24, 10.04, 3.12, true);
		wall(west, z + 12.23, depth - 12.47, 3.12, true);
		box(wash, west, 2.33, z + 10.28, 0.24, 0.79, 1.95);
		box(wood, west - 0.05, 2.23, z + 10.18, 0.34, 0.16, 2.15);
	} else wall(west, z + 5.42, depth - 5.66, 3.12, true);
	wall(right, z + 5.42, depth - 5.66, 3.12, true);
	front(
		court.x,
		court.wide,
		end,
		3.12,
		-1,
		north ? undefined : entry[0],
		!north && open,
	);
	yard.pave("clay", court.x, 0.007, z + 5.66, court.wide, 2.44);
	yard.pave(
		open ? "mosaic" : "portico",
		court.x,
		0.007,
		court.z,
		court.wide,
		court.deep,
	);
	for (let i = 0; i <= 3; i++) {
		const px = court.x + 0.17 + (i * (court.wide - 0.34)) / 3;
		box(stone, px - 0.16, 0.007, z + 7.66, 0.32, 0.23, 0.32);
		details.push({ piece: "post", colour, x: px, y: 0, z: z + 7.82, turn: 0 });
		box(dark, px - 0.195, 2.808, z + 7.67, 0.39, 0.12, 0.3);
		box(trim, px - 0.222, 2.871, z + 7.637, 0.444, 0.058, 0.382);
	}
	box(wood, court.x - 0.22, 2.926, z + 7.65, court.wide + 0.44, 0.194, 0.36);
	box(red, court.x - 0.23, 2.97, z + 8.015, court.wide + 0.46, 0.055, 0.028);
	if (open) {
		props.push(...h.pots.map((p) => ({ ...p })));
		// A low workbench and a painted border in the shade behind the posts.
		box(wood, court.x + 0.3, 0.46, z + 5.87, 2.05, 0.09, 0.48);
		for (const dx of [0.44, 2.08])
			box(dark, court.x + dx, 0.007, z + 5.94, 0.11, 0.453, 0.33);
		props.push(fitting("basket", court.x + 0.83, 0.55, z + 6.11));
		details.push(
			{ piece: "workbench", colour, x: court.x, y: 0, z: z + 5.87, turn: 0 },
			{
				piece: "loom",
				colour,
				x: right - 0.115,
				y: 0.007,
				z: z + 6.85,
				turn: -Math.PI / 2,
			},
		);
		courtyard(yard.shape, court.x, z + 5.66, court.wide, trim);
		if (north) {
			yard.pave("clay", x0, 0, z + 0.24, west - x0, 11.99);
			wall(x0, z + 12.23, west - x0, 3.16);
			details.push({
				piece: "stores",
				colour: "wood",
				x: entry[0] - 0.91,
				y: 0,
				z: z + 11.86,
				turn: Math.PI,
			});
			box(wood, x0, 2.84, z + 12.03, west - x0, 0.26, 0.21);
			// Trim the open side passage where it meets the return wall.
			box(wood, x0 + 0.02, 0, z + 10.31, 0.12, 2.98, 0.16);
			box(wash, x0, 0, z + 10.47, 0.034, 2.87, 1.77);
			box(red, x0 + 0.03, 0.68, z + 10.47, 0.023, 0.12, 1.77);
			for (let i = 1; i <= 4; i++)
				box(wood, x0, 2.83, z + i * 2.39, west - x0, 0.27, 0.16);
		} else {
			yard.pave("clay", entry[0] - 0.96, 0, end, 1.92, z + depth - end);
			for (const edge of [entry[0] - 1.2, entry[0] + 0.96])
				wall(edge, end + 0.24, z + depth - 0.48 - end, 3.12, true);
		}
		box(red, right - 0.045, 0.61, z + 6, 0.056, 0.21, end - z - 6);
		for (let i = 0; i < 9; i++)
			box(wood, court.x + (i * court.wide) / 9, 2.94, z + 5.6, 0.1, 0.17, 2.6);
	}
	// The main span may carry an upper floor. The narrow side wings carry level terraces.
	const ridge = tiled ? 4.05 * Math.tan(Math.PI / 10) : 0;
	const edge = eaves + 0.09;
	if (tiled) {
		slope(tile, x, z - 0.22, frontage, 4.27, edge - 0.071, edge + ridge);
		slope(tile, x, z + 4.05, frontage, 4.05, edge + ridge, edge);
		box(red, x, edge + ridge - 0.06, z + 3.95, frontage, 0.13, 0.2);
	} else box(wash, x, eaves - 0.04, z - 0.14, frontage, 0.18, 8.24);
	box(trim, x, eaves - 0.28, z - 0.051, frontage, 0.079, 0.062);
	box(wood, x, eaves - 0.17, z - 0.16, frontage, 0.14, 0.14);
	for (let i = 0; i < 16; i++)
		box(wood, x + 0.42 + i * 1.09, eaves - 0.29, z - 0.27, 0.12, 0.13, 0.32);
	if (upper) box(dark, x, 3.09, z + 0.24, frontage, 0.09, 7.85);
	const terrace = surface(
		"earth",
		toned([0.745, 0.618, 0.475], 0.92 + h.wash * 0.13),
	);
	box(terrace, x, 3.1, z + 8.1, court.x - x, 0.18, depth - 8.1);
	box(terrace, right, 3.1, z + 8.1, x + frontage - right, 0.18, depth - 8.1);
	box(terrace, court.x, 3.1, end, court.wide, 0.18, z + depth - end);
	box(wash, x, 3.28, z + depth - 0.19, frontage, 0.22, 0.19);
	box(trim, x, 3.43, z + depth - 0.205, frontage, 0.095, 0.251);
	for (let i = 0; i < 12; i++)
		box(
			wood,
			x + 0.61 + 1.422 * i,
			2.94,
			z + depth - 0.019,
			0.132,
			0.161,
			0.191,
		);
	for (const xx of [court.x - 0.16, right])
		box(wash, xx, 3.28, z + 8.1, 0.16, 0.18, court.deep);
	box(wash, court.x, 3.28, end, court.wide, 0.18, 0.16);
	if (h.shop) {
		yard.pave("clay", 82.2, 0, h.shop.z + 0.2, 3.8, 5.7);
	}
}

/** One party wall per boundary. Close the taller gable if neighbours have unequal roofs. */
function sideWall(yard: Yard, h: Home, west: boolean, next = h) {
	const { box, shape } = yard;
	const { x, z } = h.plot;
	const a = west ? x : x + frontage;
	const high = h.upper || next.upper ? 5.66 : 3.12;
	const gable =
		h.upper === next.upper
			? h.tiled || next.tiled
			: h.upper
				? h.tiled
				: next.tiled;
	box(cream, a - 0.14, 0, z, 0.28, high, 8.1);
	if (gable)
		for (const side of [-1, 1]) {
			const f = frame([a + side * 0.14, high, z + 4.05], (side * Math.PI) / 2);
			sheet(
				shape,
				f,
				[
					[-4.05, 0],
					[4.05, 0],
					[0, 4.05 * Math.tan(Math.PI / 10)],
				],
				[],
				0,
				cream,
			);
		}
	if (h.shop && !west) {
		// The long return of the house towards the avenue.
		yard.details.push({
			piece: "drying",
			colour: h.north ? "red" : "blue",
			x: a + 0.14,
			z: z + 4.19,
			y: 0,
			turn: Math.PI / 2,
		});
		for (const [start, length] of [
			[0, 8.85],
			[14.95, 2.3],
		] as const) {
			box(base, a + 0.139, 0, z + start, 0.038, 0.49, length);
			box(red, a + 0.139, 0.51, z + start, 0.018, 0.054, length);
		}
		for (const y of h.upper ? [1.99, 4.19] : [1.99])
			for (const near of [2.24, 6.25]) {
				yard.details.push({
					piece: "shutter",
					x: a + 0.14,
					y,
					z: z + near,
					turn: Math.PI / 2,
					colour: h.north ? "blue" : "wood",
				});
			}
		for (const y of [high - 0.203, high - 0.087]) {
			box(h.north ? blue : red, a + 0.139, y, z, 0.075, 0.049, 8.1);
		}
		if (gable)
			for (const side of [-1, 1]) {
				const centre = z + 4.05;
				yard.beam(
					wood,
					[a + 0.17, high, centre + side * 4.05],
					[a + 0.17, high + 1.33, centre],
					0.116,
					0.135,
				);
			}
		box(cream, a - 0.14, 0, z + 8.1, 0.28, 3.12, 0.75);
		box(cream, a - 0.14, 0, z + 14.95, 0.28, 3.12, depth - 14.95);
	} else box(cream, a - 0.14, 0, z + 8.1, 0.28, 3.4, depth - 8.1);
}

export function housing(t: GreekTown) {
	const yard = workshop();
	yard.details.push(...t.stoops);
	for (const [i, h] of t.houses.entries()) {
		dwelling(yard, h);
		if (h.lot === 1) sideWall(yard, h, true);
		sideWall(yard, h, false, h.lot === 5 ? h : t.houses[i + 1]!);
	}
	return yard.result;
}

/** One house in the original town coordinates. Both gables belong to this roof. */
export function greekHouse(t: GreekTown | District, index: number) {
	if ("lots" in t) {
		counted("lot index", index, 0, t.lots.length - 1);
		return streetHouse(t, index);
	}
	counted("house index", index, 0, t.houses.length - 1);
	const h = t.houses[index]!;
	const yard = workshop();
	yard.details.push(...stoopsOf([h]));
	dwelling(yard, h);
	sideWall(yard, h, true);
	sideWall(yard, h, false);
	houseShop(yard, h);
	return {
		...yard.result,
		front: {
			x: h.plot.x + frontage / 2,
			y: 0,
			z: h.entry[1],
			turn: h.north ? Math.PI : 0,
		},
	};
}
