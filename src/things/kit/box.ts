import {
	block,
	meshOf,
	plate,
	post,
	solid,
	type Flat,
	type Solid,
} from "../../algorithms/solid";
import type { Asked } from "../../algorithms/values";
import type { StuffName } from "../../parts/household/kinds";
import { alike, type Made, type Part } from "./thing";
import { grains } from "./woods";

/** All sizes include the fittings. A style supplies defaults, never a constraint on a finish or a fitting. */
export const boxValues = {
	kind: {
		means: "what it is for: storage, treasure, jewellery, filing, or shipping",
		usual: "plain",
		of: ["plain", "treasure", "jewel", "sorting", "cargo"],
	},
	wide: { means: "outside width in metres", usual: 0.6, least: 0.1, most: 1.1 },
	deep: {
		means: "outside depth in metres",
		usual: 0.36,
		least: 0.08,
		most: 0.6,
	},
	high: {
		means: "overall height with the lid closed",
		usual: 0.4,
		least: 0.08,
		most: 0.7,
	},
	thick: {
		means:
			"board thickness in metres, reduced to leave room inside small boxes",
		usual: 0.014,
		least: 0.003,
		most: 0.04,
	},
	stuff: {
		means: "the finish of the case and lid",
		usual: "usual",
		of: [
			"usual",
			"oak",
			"beech",
			"cedar",
			"walnut",
			"lacquer",
			"lacquer-red",
			"paint-blue",
			"paint-green",
			"white-paint",
			"sign-yellow",
			"gold",
			"silver",
			"lead",
		],
	},
	lid: {
		means: "a flat, domed or raised-panel lid",
		usual: "usual",
		of: ["usual", "flat", "round", "panel"],
	},
	lock: {
		means: "whether it has a keyhole and strike plate, and of what metal",
		usual: "usual",
		of: ["usual", "none", "brass", "iron"],
	},
	bands: {
		means: "the straps on the body and across the lid",
		usual: "usual",
		of: ["usual", "none", "iron", "brass"],
	},
	lining: {
		means: "cloth lining inside the case and lid",
		usual: "usual",
		of: ["usual", "none", "felt", "nap-blue", "cushion-red"],
	},
} as const;

type Box = Asked<typeof boxValues>;
type Packing = "boards" | "slats" | "carton" | "plastic";
const styles = {
	plain: {
		stuff: "oak",
		lid: "flat",
		lock: "none",
		bands: "none",
		lining: "none",
	},
	treasure: {
		stuff: "walnut",
		lid: "round",
		lock: "brass",
		bands: "iron",
		lining: "none",
	},
	jewel: {
		stuff: "lacquer",
		lid: "panel",
		lock: "brass",
		bands: "none",
		lining: "cushion-red",
	},
	sorting: {
		stuff: "paint-blue",
		lid: "flat",
		lock: "none",
		bands: "none",
		lining: "none",
	},
	cargo: {
		stuff: "beech",
		lid: "flat",
		lock: "none",
		bands: "none",
		lining: "none",
	},
} as const;

function pin(out: Solid, x: number, y: number, z: number, r: number) {
	post(out, [x, y, z - r * 0.3], [x, y, z + r * 0.42], [r * 2, r * 1.6], {
		sides: 8,
		bevel: r * 0.23,
	});
}

/** The lock is mortised in the front. Only the strike plate above it travels with the lid. */
function escutcheon(
	body: Solid,
	strike: Solid,
	hole: Solid,
	top: number,
	z: number,
	front: number,
	u: number,
) {
	const outline: Flat[] = [
		[-23, 0],
		[23, 0],
		[23, -9],
		[18, -14],
		[18, -32],
		[9, -40],
		[0, -43],
		[-9, -40],
		[-18, -32],
		[-18, -14],
		[-23, -9],
	];
	plate(
		body,
		outline.map(([x, y]) => [x * u, top + (y - 1) * u]),
		"z",
		[z - u, z + 2 * u],
		5,
	);
	block(
		strike,
		[-23 * u, top + u, front - u],
		[23 * u, top + 8 * u, front + 2 * u],
		u,
	);
	for (const s of [-1, 1]) {
		pin(body, 15 * u * s, top - 7 * u, z + 2 * u, 1.55 * u);
		pin(strike, 15 * u * s, top + 4.5 * u, front + 2 * u, 1.3 * u);
	}
	post(
		hole,
		[0, top - 19 * u, z + 1.9 * u],
		[0, top - 19 * u, z + 2.5 * u],
		[10 * u, 10 * u],
		{ sides: 16, bevel: 0 },
	);
	plate(
		hole,
		[
			[-2 * u, top - 22 * u],
			[-4 * u, top - 33 * u],
			[4 * u, top - 33 * u],
			[2 * u, top - 22 * u],
		],
		"z",
		[z + 1.9 * u, z + 2.45 * u],
	);
}

/** The opening of the card holder, measured from the bottom of the case. */
export function labelOf(
	wide: number,
	deep: number,
	high: number,
	thick: number,
) {
	const { u, top, z } = dimensions(wide, deep, high, thick, "flat", false);
	return {
		x: Math.min(0.075, wide * 0.32),
		y: Math.min(0.022, top * 0.17),
		at: top * 0.56,
		z: z + 1.5 * u,
	};
}

function holder(
	frame: Solid,
	paper: Solid,
	x: number,
	y: number,
	at: number,
	z: number,
	u: number,
) {
	block(paper, [-x - u, at - y - u, z], [x + u, at + y + u, z + u], u * 0.25, [
		"-z",
	]);
	// Two side channels and a sill. The top is open so the label can slide out.
	for (const s of [-1, 1]) {
		block(
			frame,
			[s * (x + 7 * u), at - y - 4 * u, z - u],
			[s * (x - 0.5 * u), at + y + 4 * u, z + 3 * u],
			0.8 * u,
			["-z"],
		);
		for (const t of [-1, 1])
			pin(
				frame,
				s * (x + 3.3 * u),
				at + t * (y - 1.8 * u),
				z + 3 * u,
				1.45 * u,
			);
	}
	block(
		frame,
		[-x, at - y - 4 * u, z - u],
		[x, at - y + u, z + 3 * u],
		0.55 * u,
		["-z"],
	);
	block(frame, [-x, at + y, z - u], [x, at + y + 2 * u, z + 0.6 * u], 0.4 * u, [
		"-z",
	]);
}

/** A unit is one millimetre on a medium box. The hinge barrel and front lip both fit in the requested depth. */
function dimensions(
	wide: number,
	deep: number,
	high: number,
	thick: number,
	lid: string,
	band: boolean,
) {
	const u = 0.001 * Math.min(1.8, wide / 0.32, deep / 0.2, high / 0.18);
	const wall = Math.min(thick, wide * 0.09, deep * 0.09, high * 0.15);
	const rise =
		lid === "round"
			? Math.min(deep * 0.25, high * 0.31)
			: lid === "panel"
				? 5 * u
				: 0;
	const cap = Math.max(10 * u, wall);
	const top = high - rise - cap - (band ? 1.8 * u : 0);
	return { u, wall, rise, cap, top, x: wide / 2 - 3 * u, z: deep / 2 - 6 * u };
}

/** What the lid of a box is made with: the measures of the box, and those of what stands round its mouth. */
type Shut = {
	wide: number;
	deep: number;
	u: number;
	wall: number;
	/** Half as wide and as deep as the case, outside and inside. */
	x: number;
	z: number;
	a: number;
	b: number;
	rise: number;
	cap: number;
	top: number;
	low: number;
	back: number;
	front: number;
};

/** The upper edge of the lid from its back to its front, seen from the side, and the same so far over or under it. */
function outlineOf(lid: string, { u, z, rise, cap, top, back, front }: Shut) {
	const flat = top + cap;
	const curve = (offset: number): Flat[] =>
		Array.from({ length: 21 }, (_, k) => {
			const t = k / 20;
			return [
				back + t * (front - back),
				flat + offset + rise * 4 * t * (1 - t),
			] as Flat;
		});
	const outer: Flat[] =
		lid === "round"
			? curve(0)
			: lid === "panel"
				? [
						[back, flat],
						[-z + 5 * u, flat],
						[-z + 9 * u, flat + rise],
						[z - 9 * u, flat + rise],
						[z - 5 * u, flat],
						[front, flat],
					]
				: [
						[back, flat],
						[front, flat],
					];
	return { curve, outer };
}

/** The ends fill the space underneath an arch. Its inside is hollow. */
function lidOn(
	{
		cover,
		inner,
		border,
		velvet,
		medallion,
	}: Record<"cover" | "inner" | "border" | "velvet" | "medallion", Solid>,
	size: Shut,
	{
		lid,
		ornate,
		trimmed,
		bevel,
		liner,
		packing,
	}: {
		lid: string;
		ornate: boolean;
		trimmed: boolean;
		bevel: number;
		liner: number;
		packing?: Packing;
	},
) {
	const { wide, deep, u, wall, x, z, a, b, rise, cap, top, low, back, front } =
		size;
	const { curve, outer } = outlineOf(lid, size);
	const flat = top + cap;
	const round = lid === "round";
	if (round) {
		const bottom = curve(low - flat);
		plate(cover, [...outer, ...bottom.toReversed()], "x", [
			-wide / 2,
			wide / 2,
		]);
		if (liner) {
			const cloth = curve(low - flat - liner).slice(1, -1);
			plate(velvet, [...bottom.slice(1, -1), ...cloth.toReversed()], "x", [
				-a + liner,
				a - liner,
			]);
		}
		for (const s of [-1, 1]) {
			const start = s > 0 ? a : -x;
			plate(inner, bottom, "x", [start, start + wall]);
		}
	} else {
		block(cover, [-wide / 2, low, back], [wide / 2, flat, front], bevel);
		if (lid === "panel") {
			block(
				cover,
				[-x + 7 * u, flat, -z + 7 * u],
				[x - 7 * u, flat + rise, z - 7 * u],
				2 * u,
				["-y"],
			);
			for (const s of [-1, 1]) {
				block(
					border,
					[-x + 5 * u, flat, s * (z - 5 * u)],
					[x - 5 * u, flat + 1.5 * u, s * (z - 8 * u)],
					0.45 * u,
					["-y"],
				);
				block(
					border,
					[s * (x - 5 * u), flat, -z + 8 * u],
					[s * (x - 8 * u), flat + 1.5 * u, z - 8 * u],
					0.45 * u,
					["-y"],
				);
			}
		}
		if (ornate) {
			// Eight brass leaves around a lozenge of pale wood, flush with the lid.
			const y = flat + rise;
			const v = Math.min(wide, deep) * 0.17;
			for (let k = 0; k < 8; k++) {
				const c = Math.cos((k * Math.PI) / 4),
					s = Math.sin((k * Math.PI) / 4);
				const leaf: Flat[] = [
					[0.21, 0],
					[0.48, -0.13],
					[k % 2 ? 0.76 : 1, 0],
					[0.48, 0.13],
				];
				plate(
					border,
					leaf.map(([a, b]) => [v * (a * c - b * s), v * (a * s + b * c)]),
					"y",
					[y - u, y + 0.21 * u],
				);
			}
			plate(
				medallion,
				[
					[v * 0.19, 0],
					[0, v * 0.19],
					[-v * 0.19, 0],
					[0, -v * 0.19],
				],
				"y",
				[y - u, y + 0.21 * u],
			);
		}
		if (packing === "carton")
			block(
				border,
				[-wide / 2, flat - u, -14 * u],
				[wide / 2, flat + 0.15 * u, 14 * u],
				0,
			);
	}
	// A shallow panel inside the lid clears the back wall throughout the swing.
	if (!round) {
		const under = liner ? velvet : inner;
		block(
			under,
			[-a + 4 * u, top - 2 * u, -b + 5 * u],
			[a - 4 * u, low, b - 4 * u],
			0.8 * u,
			["+y"],
		);
		if (trimmed) {
			for (const s of [-1, 1]) {
				block(
					border,
					[-a + 6 * u, top - 2.6 * u, s * (b - 7 * u)],
					[a - 6 * u, top - u, s * (b - 9 * u)],
					0.5 * u,
					["+y"],
				);
				block(
					border,
					[s * (a - 6 * u), top - 2.6 * u, -b + 9 * u],
					[s * (a - 8 * u), top - u, b - 9 * u],
					0.5 * u,
					["+y"],
				);
			}
		}
	}
}

/** Straps across the lid, and down over its front edge. */
function strapsOn(
	strip: Solid,
	size: Shut,
	{ lid, at: aside, half }: { lid: string; at: number; half: number },
) {
	const { u, cap, top, low, front } = size;
	const { outer } = outlineOf(lid, size);
	const flat = top + cap;
	const path = outer.map(([z, y]): Flat => [z, y + 1.8 * u]);
	for (const s of [-1, 1]) {
		const at = s * aside;
		plate(strip, [...path, ...outer.toReversed()], "x", [at - half, at + half]);
		block(
			strip,
			[at - half, low, front - 1.9 * u],
			[at + half, flat, front + 0.2 * u],
			0.25 * u,
		);
	}
}

function hingesOn(
	hinges: Solid,
	wings: Solid,
	{ u, x, z, cap, top, low, back }: Shut,
	axis: number,
) {
	// A fixed pin, two outer knuckles and a centre knuckle attached to the moving leaf.
	for (const s of [-1, 1]) {
		const at = x * s * 0.53;
		const knuckle = (out: Solid, from: number, to: number, r: number) =>
			post(
				out,
				[at + from * u, top, axis],
				[at + to * u, top, axis],
				[r * u, r * u],
				{ sides: 8, bevel: 0.16 * u },
			);
		knuckle(hinges, -17, 17, 2.5);
		knuckle(hinges, -16, -8.3, 4);
		knuckle(hinges, 8.3, 16, 4);
		knuckle(wings, -8, 8, 4);
		for (const side of [-1, 1]) {
			const from = at + side * 12 * u;
			block(
				hinges,
				[from - 3 * u, top - 13 * u, axis],
				[from + 3 * u, top - u, -z + u],
				0.42 * u,
			);
		}
		block(
			wings,
			[at - 7 * u, top + u, axis],
			[at + 7 * u, top + cap - u, back + u],
			0.44 * u,
		);
		// Visible on the underside when open.
		block(
			wings,
			[at - 12 * u, low - 0.7 * u, back],
			[at + 12 * u, low, back + 14 * u],
			0.24 * u,
		);
		for (const k of [-1, 1])
			post(
				wings,
				[at + k * 7 * u, low - 0.7 * u, back + 7 * u],
				[at + k * 7 * u, low - 0.95 * u, back + 7 * u],
				[2.8 * u, 2.3 * u],
				{ sides: 8, bevel: 0 },
			);
	}
}

type Options = {
	open?: boolean;
	frame?: boolean;
	packing?: Packing;
	plastic?: "blue-plastic" | "green-plastic";
};
export function makeBox(
	ask: Box,
	{
		open = false,
		frame: labelled = ask.kind === "sorting",
		packing,
		plastic,
	}: Options = {},
): Made {
	const { kind, wide, deep, high, thick } = ask;
	const style = styles[kind];
	const lid = ask.lid === "usual" ? style.lid : ask.lid;
	const lock = open ? "none" : ask.lock === "usual" ? style.lock : ask.lock;
	const bands = ask.bands === "usual" ? style.bands : ask.bands;
	const lining = ask.lining === "usual" ? style.lining : ask.lining;
	const finish = ask.stuff === "usual" ? style.stuff : ask.stuff;
	const stuff: StuffName =
		packing === "carton"
			? "kraft"
			: packing === "plastic"
				? (plastic ?? "blue-plastic")
				: finish === "silver"
					? "nickel"
					: finish;
	const end =
		stuff === "oak" ||
		stuff === "walnut" ||
		stuff === "beech" ||
		stuff === "cedar"
			? grains[stuff].in
			: stuff;
	const {
		u,
		wall,
		x,
		z,
		rise,
		cap,
		top: shut,
	} = dimensions(wide, deep, high, thick, lid, bands !== "none");
	const top = open ? high : shut;
	const back = -deep / 2 + 4.4 * u,
		front = deep / 2 - (lock === "none" ? 0 : 2.55 * u),
		axis = 2 * u - deep / 2;
	const bevel = Math.min(1.6 * u, wall * 0.24);
	const [a, b] = [x - wall, z - wall];
	const liner = lining === "none" ? 0 : 2 * u;
	const [body, ends, base, rim, cloth, planks, rails] = [
		solid(),
		solid(),
		solid(),
		solid(),
		solid(),
		solid(),
		solid(),
	];
	const [cover, inner, border, velvet, strip] = [
		solid(),
		solid(),
		solid(),
		solid(),
		solid(),
	];
	const [hinges, wings, locks, strike, hole, frame, slip] = [
		solid(),
		solid(),
		solid(),
		solid(),
		solid(),
		solid(),
		solid(),
	];
	const [corners, accent, medallion] = [solid(), solid(), solid()];
	const parts: Part[] = [];
	function add(name: string, stuff: StuffName, out: Solid, moving = false) {
		if (out.index.length)
			parts.push({
				name,
				stuff,
				shape: meshOf(out),
				...(moving && !packing && { on: "lid" }),
			});
	}
	const ornate = kind === "jewel";
	const cargo = kind === "cargo";
	const woodCargo = cargo && packing !== "carton" && packing !== "plastic";
	const boards =
		woodCargo || kind === "treasure" ? Math.max(2, Math.round(top / 0.125)) : 1;
	const gap = packing === "slats" ? Math.min(0.032, (top / boards) * 0.23) : 0;
	const pitch = (top - wall) / boards;
	/** How high up hands have it: on the middle one of its slats, and not between two. */
	const held = gap
		? wall + (Math.floor(boards / 2) + 0.5) * pitch - gap / 2
		: (top + wall) * 0.5;
	// The four wall ends butt together above a continuous bottom board.
	block(base, [-x, 0, -z], [x, wall, z], bevel);
	for (const s of [-1, 1]) {
		for (let j = 0; j < boards; j++) {
			const low = wall + j * pitch,
				to = wall + (j + 1) * pitch - (j + 1 < boards ? gap : 0);
			block(body, [-x, low, s * z], [x, to, s * b], bevel);
			block(ends, [s * x, low, -b], [s * a, to, b], bevel);
		}
		if (woodCargo) {
			for (const side of [-1, 1]) {
				const at = side * (x - 17 * u);
				block(
					rails,
					[at - 13 * u, 0, s * z],
					[at + 13 * u, top, s * (z + 4 * u)],
					u,
					[s > 0 ? "-z" : "+z"],
				);
				block(
					rails,
					[side * x, 0, s * (z - 28 * u)],
					[side * (x + 3 * u), top, s * z],
					u,
				);
				for (let j = 0; j < boards; j++)
					if (s > 0)
						pin(hinges, at, wall + (j + 0.42) * pitch, z + 4 * u, 1.7 * u);
			}
		}
		if (ornate || kind === "treasure" || kind === "sorting") {
			// Pairs of turned corner protectors. The front and end plates meet at the arris.
			const height = ornate ? 9 * u : 16 * u;
			for (const t of [-1, 1]) {
				block(
					corners,
					[s * (x - 19 * u), 0, t * (z - 0.8 * u)],
					[s * (x + 1.5 * u), height, t * (z + 1.5 * u)],
					0.55 * u,
				);
				block(
					corners,
					[s * (x - 0.8 * u), 0, t * (z - 18 * u)],
					[s * (x + 1.5 * u), height, t * (z - 0.8 * u)],
					0.55 * u,
				);
				if (!ornate && t > 0)
					pin(accent, s * (x - 10 * u), height / 2, z + 1.5 * u, 1.65 * u);
			}
			if (ornate) {
				for (const y of [5 * u, top - 4 * u]) {
					block(
						accent,
						[-x, y - u, s * z],
						[x, y + u, s * (z + 0.8 * u)],
						0.25 * u,
					);
					block(
						accent,
						[s * x, y - u, -z],
						[s * (x + 0.8 * u), y + u, z],
						0.25 * u,
					);
				}
			}
		}
		if (packing === "plastic") {
			for (let j = -3; j <= 3; j++) {
				const at = (x * j) / 4;
				block(
					rails,
					[at - 3 * u, wall, s * z],
					[at + 3 * u, top, s * (z + 3 * u)],
					u,
				);
			}
		}
		// Exposed end grain at the mouth of painted filing boxes.
		if (kind === "sorting" || ornate) {
			const edge = Math.min(wall * 0.55, 4 * u);
			block(
				rim,
				[-x + bevel, top - 3 * u, s * (b + edge)],
				[x - bevel, top + 0.25 * u, s * (b - u)],
				0.5 * u,
			);
			block(
				rim,
				[s * (a - u), top - 3 * u, -b + u],
				[s * (a + edge), top + 0.25 * u, b - u],
				0.5 * u,
			);
		}
		if (liner) {
			block(
				cloth,
				[-a, wall, s * b],
				[a, top - 4 * u, s * (b - liner)],
				0.5 * u,
			);
			block(
				cloth,
				[s * a, wall, -b + liner],
				[s * (a - liner), top - 4 * u, b - liner],
				0.5 * u,
			);
		}
	}
	if (liner)
		block(
			cloth,
			[-a + liner, wall, -b + liner],
			[a - liner, wall + liner, b - liner],
			0.6 * u,
		);
	if (labelled) {
		const label = labelOf(wide, deep, high, thick);
		const space = lock === "none" ? top : top - 47 * u;
		holder(
			frame,
			slip,
			Math.min(label.x, bands === "none" ? x : x * 0.47),
			Math.min(label.y, space * 0.24),
			Math.min(label.at, space * 0.56),
			z,
			u,
		);
	}
	const strapX = x * 0.7,
		strap = Math.min(wide * 0.037, 13 * u);
	if (bands !== "none")
		for (const s of [-1, 1]) {
			const at = s * strapX;
			for (const side of [-1, 1])
				block(
					planks,
					[at - strap, 0, side * z],
					[at + strap, top - 0.4 * u, side * (z + 1.8 * u)],
					0.45 * u,
				);
			for (const y of [9 * u, top / 2, top - 9 * u])
				pin(hinges, at, y, z + 1.8 * u, 2.1 * u);
		}
	if (!open) {
		const low = top + (ornate || kind === "sorting" ? 0.25 * u : 0);
		const size = {
			...ask,
			u,
			wall,
			x,
			z,
			a,
			b,
			rise,
			cap,
			top,
			low,
			back,
			front,
		};
		const looks = {
			lid,
			ornate,
			bevel,
			liner,
			packing,
			trimmed: ornate || kind === "sorting",
		};
		lidOn({ cover, inner, border, velvet, medallion }, size, looks);
		if (bands !== "none")
			strapsOn(strip, size, { lid, at: strapX, half: strap });
		if (lock !== "none") escutcheon(locks, strike, hole, top, z, front, u);
		// (The flaps of a carton turn on their own folds.)
		if (packing !== "carton") hingesOn(hinges, wings, size, axis);
	}
	add("case", stuff, body);
	add("corners", kind === "treasure" ? "iron" : "brass", corners);
	add("inlay", "gold", accent);
	add("lozenge", "beech", medallion, true);
	add("ends", end, ends);
	add("base", stuff, base);
	add("rails", end, rails);
	add("rim", ornate ? "brass" : "beech", rim);
	add("lining", lining === "none" ? "felt" : lining, cloth);
	add("bands", bands === "iron" ? "iron" : "brass", planks);
	add("hinges", "brass", hinges);
	add("lock", lock === "iron" ? "iron" : "brass", locks);
	add("keyhole", "well", hole);
	add("frame", "brass", frame);
	add("slip", "paper", slip);
	add("lid", stuff, cover, true);
	add("inside-lid", kind === "sorting" ? "beech" : end, inner, true);
	add("lid-trim", packing === "carton" ? "card" : "brass", border, true);
	add("lid-lining", lining === "none" ? "felt" : lining, velvet, true);
	add("lid-bands", bands === "iron" ? "iron" : "brass", strip, true);
	add("hinge-leaves", "brass", wings, true);
	add("strike", lock === "iron" ? "iron" : "brass", strike, true);
	const floor = wall + liner;
	return {
		parts,
		...(!open &&
			!packing && {
				joints: [
					{
						name: "lid",
						at: [0, top, axis] as const,
						turns: { about: [-1, 0, 0] as const, most: 1.86 },
					},
				],
			}),
		grips: {
			both: alike({ palm: [x, held, 0], into: [-1, 0, 0] }),
		},
		spots: {
			inside: {
				at: [0, floor, 0],
				wide: (a - liner - u) * 2,
				deep: (b - liner - u) * 2,
				high: top - floor - (open ? 0 : 3 * u),
			},
		},
	};
}
