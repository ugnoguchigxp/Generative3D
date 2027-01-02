/** Houses of stone in a castle: halls and chapels, the long wings of a palace, and its great house with towers on the roof. */
import { board, type Frame, type P, turned, within } from "../house/pieces";
import {
	crossOn,
	gabled,
	lid,
	manyIn,
	oblongOf,
	type Opening,
	pierced,
	pinnacle,
	ringOf,
	sidesOf,
	spire,
	walls,
	type Work,
} from "../landmark/kit";
import { battlements, corbels } from "../landmark/kit";
import { type Site, tower } from "../landmark/fort";
import { rectOf } from "../landmark/pylon";
import type { House } from "./houses";
import type { Look } from "./looks";
import { brokenWall } from "./ruin";

/** How high a storey is, and how far apart windows are. */
const STOREY = 3.9;
export const storeysOf = (house: House) =>
	house.kind === "chapel" || house.kind === "barn"
		? 1
		: Math.max(1, Math.round(house.eaves / STOREY));

function windowsOn(
	house: House,
	look: Look,
	wide: number,
	side: "front" | "back" | "end",
): Opening[] {
	const storeys = storeysOf(house);
	const each = house.eaves / storeys;
	const { window: own, plain } = look;
	const round = { ...plain, wide: 0.2, out: 0.06 };
	if (house.kind === "chapel") {
		if (side === "end") return [];
		const many = manyIn(wide, 3.4);
		return Array.from({ length: many }, (_, k): Opening => ({
			x: -wide / 2 + (wide * (k + 0.5)) / many,
			y: house.eaves * 0.3,
			wide: 1.15,
			high: house.eaves * 0.36,
			head: "pointed",
			lights: 2,
			deep: 0.5,
			fill: "glass",
			round,
		})).filter((_, k) => side !== "front" || k !== many - 1);
	}
	const plainOne = house.kind === "kitchen" || house.kind === "barn";
	const many = manyIn(wide, plainOne ? 5 : own.wide * 2.6);
	const out: Opening[] = [];
	for (let s = 0; s < storeys; s++) {
		// What stands on the ward's wall has no window that one could climb in at.
		if (side === "back" && (house.off || s < 1)) continue;
		for (let k = 0; k < many; k++) {
			const small = plainOne || (side === "end" && s === 0);
			const wideOne = Math.min(
				own.wide * (small ? 0.62 : 1),
				wide / many - 0.7,
			);
			if (wideOne < 0.35) continue;
			out.push({
				...own,
				x: -wide / 2 + (wide * (k + 0.5)) / many,
				y: each * s + each * 0.27,
				wide: wideOne,
				high: Math.min(
					own.high * (small ? 0.6 : 1),
					each * (own.head === "flat" ? 0.6 : 0.46),
				),
				lights: small ? 1 : (own.lights ?? 1),
				deep: 0.42,
				fill: "glass",
				round,
			});
		}
	}
	return out;
}
const doorOf = (look: Look, x: number, wide = 1.5): Opening => ({
	x,
	y: 0,
	wide,
	high: look.window.head === "flat" ? 2.5 : 1.9,
	head: look.window.head,
	deep: 0.5,
	fill: "door",
	leaf: { ...look.beam, stuff: "planks" },
	round: { ...look.plain, wide: 0.3, out: 0.09 },
});

/** A gable that goes up in steps past the roof. */
function steppedGable(
	work: Work,
	f: Frame,
	broad: number,
	eaves: number,
	peak: number,
	look: Look,
) {
	const { out } = work;
	const many = 6;
	for (let k = 0; k < many; k++) {
		const half = (broad / 2) * (1 - k / many) + 0.12;
		const [y0, y1] = [
			eaves + ((peak - eaves) * k) / many,
			eaves + ((peak - eaves) * (k + 1)) / many + 0.55,
		];
		board(out, f, [-half, y0, -0.5], [half, y1, 0.02], look.wall, {
			but: "d",
			laid: true,
		});
		board(
			out,
			f,
			[-half - 0.06, y1, -0.56],
			[half + 0.06, y1 + 0.1, 0.08],
			look.plain,
		);
	}
}
function chimney(
	{ out }: Work,
	f: Frame,
	x: number,
	z: number,
	low: number,
	high: number,
	look: Look,
	wide = 0.95,
) {
	board(
		out,
		f,
		[x - wide / 2, low, z - 0.4],
		[x + wide / 2, high, z + 0.4],
		look.wall,
		{ but: "td", laid: true },
	);
	board(
		out,
		f,
		[x - wide / 2 - 0.1, high - 0.3, z - 0.5],
		[x + wide / 2 + 0.1, high, z + 0.5],
		look.plain,
	);
	board(
		out,
		f,
		[x - wide / 2 + 0.18, high, z - 0.24],
		[x + wide / 2 - 0.18, high + 0.02, z + 0.24],
		{ stuff: "dark", tint: [0.1, 0.09, 0.08] },
		{ but: "d" },
	);
}
/** A window with a roof of its own, that stands on the slope of another. */
function dormer(
	work: Work,
	f: Frame,
	x: number,
	z: number,
	y: number,
	look: Look,
) {
	const own = within(f, [x, y, z]);
	const [wide, high] = [1.75, 2.3];
	const back = -2.6;
	pierced(
		work,
		own,
		oblongOf(-wide / 2, wide / 2, -0.6, high),
		[
			{
				...look.window,
				x: 0,
				y: 0.35,
				wide: 1,
				high: look.window.head === "flat" ? 1.55 : 1.1,
				deep: 0.25,
				fill: "glass",
			},
		],
		look.plain,
	);
	for (const s of [-1, 1])
		board(
			work.out,
			own,
			[s * (wide / 2) - 0.02, -0.4, back],
			[s * (wide / 2) + 0.02, high, 0],
			look.plain,
			{ but: "fbtd", laid: true },
		);
	const top = gabled(work.out, own, {
		wide,
		from: back,
		to: 0,
		low: high,
		pitch: 1.35,
		over: 0.1,
		thick: 0.08,
		cover: look.cover,
		under: look.beam,
		wall: look.plain,
	});
	pinnacle(work.out, own, [0, top - 0.25, -0.12], 0.26, 1, look.plain, 0);
}

/** A house with its door at +z and its ridge along x. Answers how high it goes. */
export function dwelling(
	work: Work,
	f: Frame,
	house: House,
	look: Look,
): number {
	const { out, detail } = work;
	const { long, broad, eaves, deep, kind } = house;
	const chapel = kind === "chapel";
	const grand = kind === "wing" && house.eaves > 9;
	const ends = [
		within(f, [long / 2, 0, 0], Math.PI / 2),
		within(f, [-long / 2, 0, 0], -Math.PI / 2),
	] as const;
	const [front, back] = [
		within(f, [0, 0, broad / 2]),
		within(f, [0, 0, -broad / 2], Math.PI),
	] as const;
	const faces = [
		[front, long, "front"],
		[back, long, "back"],
		[ends[0], broad, "end"],
		[ends[1], broad, "end"],
	] as const;
	const doors = chapel
		? [doorOf(look, long / 2 - 1.9)]
		: kind === "barn"
			? [doorOf(look, 0, 2.6)]
			: long > 30
				? [-0.25, 0.25].map((t) => doorOf(look, long * t))
				: [doorOf(look, 0)];
	const openingsOf = (wide: number, side: "front" | "back" | "end") => {
		const all = windowsOn(house, look, wide, side);
		return side === "front"
			? [
					...all.filter((o) =>
						doors.every(
							(d) =>
								o.y > 3.1 || Math.abs(o.x - d.x) > (o.wide + d.wide) / 2 + 0.5,
						),
					),
					...doors,
				]
			: all;
	};
	if (look.ruin) {
		faces.forEach(([own, wide, side], i) =>
			brokenWall(
				work,
				own,
				[-wide / 2, wide / 2],
				eaves * 1.12,
				0.8,
				deep,
				house.long * 13 + i * 7,
				look,
				openingsOf(wide, side),
			),
		);
		return eaves;
	}
	const flat = look.flat;
	const pitch = grand
		? Math.max(look.pitch, 1.25)
		: chapel
			? Math.max(1.25, look.pitch)
			: look.pitch;
	const peak = flat ? eaves : eaves + (broad / 2) * pitch;
	for (const [own, wide, side] of faces) {
		const outline: P[] =
			side === "end" && !flat
				? [
						[-wide / 2, 0],
						[wide / 2, 0],
						[wide / 2, eaves],
						[0, peak],
						[-wide / 2, eaves],
					]
				: oblongOf(-wide / 2, wide / 2, 0, eaves);
		const openings = openingsOf(wide, side);
		if (chapel && side === "end")
			openings.push({
				x: 0,
				y: eaves * 0.36,
				wide: broad * 0.34,
				high: eaves * 0.52,
				head: "pointed",
				lights: 3,
				deep: 0.5,
				fill: "glass",
				round: { ...look.plain, wide: 0.26, out: 0.08 },
			});
		pierced(work, own, outline, openings, look.wall);
		if (deep > 0.1)
			board(
				out,
				own,
				[-wide / 2, -deep, -0.4],
				[wide / 2, 0, 0.12],
				look.wall,
				{ but: "bd", laid: true },
			);
		if (grand && detail)
			for (let s = 1; s < storeysOf(house); s++) {
				const y = (eaves * s) / storeysOf(house);
				board(
					out,
					own,
					[-wide / 2, y - 0.16, 0],
					[wide / 2, y, 0.1],
					look.plain,
					{ but: "b" },
				);
			}
		if (side !== "end" || flat)
			board(
				out,
				own,
				[-wide / 2, eaves - 0.34, 0],
				[wide / 2, eaves, 0.22],
				look.plain,
				{ but: "b" },
			);
	}
	if (flat) {
		const ring = rectOf([0, 0], long, broad);
		lid(out, f, ring, eaves, look.plain);
		for (const [own, wide] of faces)
			battlements(
				out,
				own,
				[-wide / 2, wide / 2],
				eaves - 0.02,
				{ thick: 0.45 },
				look.wall,
			);
		return eaves + 1.6;
	}
	const roof = within(f, [0, 0, 0], Math.PI / 2);
	const top = gabled(out, roof, {
		wide: broad,
		from: -long / 2,
		to: long / 2,
		low: eaves,
		pitch,
		over: 0.4,
		reach: look.stepped ? -0.4 : 0.22,
		thick: 0.17,
		cover: look.cover,
		under: look.beam,
	});
	if (look.stepped)
		for (const own of ends) steppedGable(work, own, broad, eaves, peak, look);
	if (chapel) {
		crossOn(
			out,
			ends[0],
			[0, look.stepped ? peak + 0.7 : top, -0.2],
			1.2,
			look.plain,
		);
		// A small arch for the bell, over the other end.
		const own = within(f, [-long / 2 + 0.55, 0, 0], -Math.PI / 2);
		pierced(
			work,
			own,
			oblongOf(-0.95, 0.95, peak - 1.2, peak + 2.2),
			[
				{
					x: 0,
					y: peak + 0.5,
					wide: 0.95,
					high: 0.8,
					head: "round",
					deep: 0.7,
					fill: "none",
				},
			],
			look.plain,
		);
		pierced(
			work,
			within(own, [0, 0, -0.7], Math.PI),
			oblongOf(-0.95, 0.95, peak - 1.2, peak + 2.2),
			[
				{
					x: 0,
					y: peak + 0.5,
					wide: 0.95,
					high: 0.8,
					head: "round",
					deep: 0.01,
					fill: "none",
				},
			],
			look.plain,
		);
		for (const s of [-1, 1])
			board(
				out,
				own,
				[s * 0.95 - 0.01, peak - 1.2, -0.7],
				[s * 0.95 + 0.01, peak + 2.2, 0],
				look.plain,
				{ but: "fbtd", laid: true },
			);
		spire(
			out,
			own,
			rectOf([0, -0.35], 2.2, 0.95),
			peak + 2.2,
			[0, peak + 3.3, -0.35],
			look.plain,
		);
		return peak + 3.3;
	}
	if (kind === "barn") return top;
	const stacks =
		kind === "kitchen" ? 1 : Math.max(1, Math.round(long / (grand ? 9 : 14)));
	for (let k = 0; k < stacks; k++) {
		const x = -long / 2 + (long * (k + 0.5)) / stacks + 1.1;
		chimney(
			work,
			f,
			x,
			kind === "kitchen" ? -broad * 0.2 : broad * 0.07 * (k % 2 ? 1 : -1),
			eaves + broad * 0.2,
			top + (kind === "kitchen" ? 2 : 1.5),
			look,
			kind === "kitchen" ? 1.7 : grand ? 1.5 : 0.95,
		);
	}
	if (grand && detail) {
		const many = Math.max(1, Math.round(long / 7));
		for (let k = 0; k < many; k++) {
			const x = -long / 2 + (long * (k + 0.5)) / many;
			for (const own of house.off ? [front] : [front, back])
				dormer(work, own, own === front ? x : -x, -1.05, eaves + 0.95, look);
		}
	}
	return top + 1.5;
}

/** The great house of a palace: four round towers, a steep roof cut off flat, and on it a lantern among chimneys. */
export function greatHouse(
	work: Work,
	f: Frame,
	house: House,
	look: Look,
	site: Site,
): number {
	const { out, detail } = work;
	const { long, broad, eaves, deep } = house;
	const r = Math.min(long, broad) * 0.19;
	const own: House = { ...house, kind: "wing", off: 0 };
	for (const [s, { own: side, wide }] of sidesOf(
		f,
		[0, 0],
		long,
		broad,
	).entries()) {
		const windows = windowsOn(own, look, wide - r * 2.1, s ? "back" : "front");
		const openings = s
			? windows
			: [
					...windows.filter((o) => o.y > 3.6 || Math.abs(o.x) > 2.4),
					doorOf(look, 0, 2),
				];
		if (look.ruin) {
			brokenWall(
				work,
				side,
				[-wide / 2, wide / 2],
				eaves * 1.1,
				1.1,
				deep,
				wide * 9 + s * 5,
				look,
				openings,
			);
			continue;
		}
		pierced(
			work,
			side,
			oblongOf(-wide / 2, wide / 2, 0, eaves),
			openings,
			look.wall,
		);
		board(out, side, [-wide / 2, -deep, -0.4], [wide / 2, 0, 0.14], look.wall, {
			but: "bd",
			laid: true,
		});
		for (let k = 1; k < storeysOf(own); k++) {
			const y = (eaves * k) / storeysOf(own);
			board(
				out,
				side,
				[-wide / 2, y - 0.18, 0],
				[wide / 2, y, 0.12],
				look.plain,
				{ but: "b" },
			);
		}
		corbels(
			out,
			side,
			[-wide / 2, wide / 2],
			eaves,
			{ by: 0.35, high: 0.7, apart: 1.2, wide: 0.4 },
			look.plain,
		);
		board(
			out,
			side,
			[-wide / 2, eaves - 0.05, -0.3],
			[wide / 2, eaves + 0.75, 0.38],
			look.plain,
		);
	}
	if (look.ruin) return eaves;
	const [u, v] = [long - 1.4, broad - 1.4];
	const rise = broad * 0.44;
	const flatTop = 0.4;
	walls(
		out,
		f,
		rectOf([0, 0], u, v),
		eaves,
		rectOf([0, 0], u * flatTop, v * flatTop),
		eaves + rise,
		look.cover,
	);
	lid(out, f, rectOf([0, 0], long, broad), eaves, look.plain);
	const deck = eaves + rise;
	lid(
		out,
		f,
		rectOf([0, 0], u * flatTop + 0.5, v * flatTop + 0.5),
		deck,
		look.plain,
	);
	board(
		out,
		f,
		[-(u * flatTop) / 2 - 0.25, deck - 0.3, -(v * flatTop) / 2 - 0.25],
		[(u * flatTop) / 2 + 0.25, deck, (v * flatTop) / 2 + 0.25],
		look.plain,
		{ but: "td" },
	);
	for (const [x, z] of rectOf([0, 0], long, broad))
		tower(
			{ ...site, round: true, pointed: true },
			within(f, [x, 0, z]),
			r * 2,
			eaves + 1.6,
			{ deep, lean: 0.05, over: 0.32 },
		);
	// The lantern: a ring of openings, a smaller one over it, and a cap.
	const rr = Math.min(u, v) * 0.125;
	const sides = 8;
	let y = deck;
	for (const [by, high] of [
		[1, 4.2],
		[0.62, 2.6],
	] as const) {
		const ring = ringOf(sides, rr * by);
		walls(out, f, ring, y, ring, y + high, look.plain);
		for (let k = 0; k < (detail ? sides : 0); k++) {
			const a = (k / sides) * Math.PI * 2;
			const face = rr * by * Math.cos(Math.PI / sides);
			const side = within(f, [Math.sin(a) * face, y, Math.cos(a) * face], a);
			const half = rr * by * Math.sin(Math.PI / sides) * 0.6;
			board(
				out,
				side,
				[-half, 0.6, -0.1],
				[half, high - 0.7, 0.03],
				{ stuff: "dark", tint: [0.13, 0.13, 0.13] },
				{ but: "b" },
			);
		}
		const wider = ringOf(sides, rr * by + 0.28);
		lid(out, f, wider, y + high, look.plain, false, 0.6);
		walls(out, f, wider, y + high, wider, y + high + 0.28, look.plain);
		lid(out, f, wider, y + high + 0.28, look.plain);
		y += high + 0.28;
	}
	turned(
		out,
		f,
		[0, y, 0],
		[
			[rr * 0.62, 0],
			[rr * 0.55, rr * 0.5],
			[rr * 0.2, rr * 0.95],
			[0.12, rr * 1.1],
			[0.1, rr * 1.9],
			[0.01, rr * 2.1],
		],
		look.cover,
		16,
	);
	const spots = [
		[-0.31, -0.24],
		[0.31, -0.24],
		[-0.31, 0.24],
		[0.31, 0.24],
		[0, 0.33],
		[0, -0.33],
	] as const;
	for (const [i, [a, b]] of spots.entries())
		chimney(
			work,
			f,
			a * u,
			b * v,
			eaves + rise * 0.3,
			deck + 2.6 + (i % 2) * 1.1,
			look,
			1.35,
		);
	for (const [i, side] of sidesOf(f, [0, 0], long, broad).entries()) {
		const many = Math.max(1, Math.round((side.wide - r * 2.4) / 5.2));
		for (let k = 0; k < (detail ? many : 0); k++)
			dormer(
				work,
				side.own,
				(side.wide - r * 2.4) * ((k + 0.5) / many - 0.5),
				-1.5,
				eaves + (i % 2 ? 1.3 : 1.1),
				look,
			);
	}
	return y + rr * 2.1;
}
