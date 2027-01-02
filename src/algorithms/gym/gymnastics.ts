/**
 * Lays out a gymnastics hall: each apparatus with the room that it needs about it, as many of them as go into the floor.
 * They are fitted like parcels into a van, tried in several orders; what finds no room is told of.
 */
import type { P } from "../stadium/ring";
import { within } from "../stadium/ring";
import { type Of, toned, type Writer } from "../venue/writer";
import { white } from "./looks";
import type { Free } from "./rules";
import type { Shelf } from "./shelf";
import type { GymAsked } from "./values";

export const apparatus = [
	"floor",
	"vault",
	"pommel",
	"rings",
	"parallel",
	"highbar",
	"uneven",
	"beam",
] as const;
export type Apparatus = (typeof apparatus)[number];
/** Across and along, with the room that has to be round it. */
const needs: Record<Apparatus, readonly [number, number]> = {
	floor: [18, 18],
	vault: [5, 35],
	pommel: [4, 4],
	rings: [6, 6],
	parallel: [6, 12],
	highbar: [6, 12],
	uneven: [6, 14],
	beam: [6, 18],
};
/** The mats that lie under it. */
const mats: Partial<Record<Apparatus, readonly [number, number, number]>> = {
	pommel: [4, 4, 0.1],
	rings: [2.4, 5.5, 0.2],
	parallel: [4.7, 11, 0.2],
	highbar: [3, 12, 0.2],
	uneven: [4.7, 11, 0.2],
	beam: [4, 18, 0.2],
};
const whose: Record<"men" | "women" | "both", readonly Apparatus[]> = {
	men: ["floor", "vault", "pommel", "rings", "parallel", "highbar"],
	women: ["floor", "vault", "uneven", "beam"],
	both: apparatus,
};
export type Parcel = {
	name: Apparatus;
	/** Its middle, how much it takes up in the hall, and whether its length goes across. */
	x: number;
	z: number;
	wide: number;
	long: number;
	across: boolean;
};
type Box = { x: number; z: number; w: number; l: number };
/** The least that a run-up for the vault is made, where there is no room for all 25 m of it. */
const SHORT = 22;

export function arranged(
	asked: GymAsked,
	free: Free,
): { parcels: Parcel[]; left: Apparatus[] } {
	const names = whose[asked.gymnasts];
	const [wide, long] = [free.x1 - free.x0 - 0.6, free.z1 - free.z0 - 0.6];
	const run = Math.max(SHORT, Math.min(35, Math.max(wide, long)));
	const close = fitted(names, run, [wide, long], 0, asked.lie);
	// They stand as far from one another as they can, if that leaves none of them out.
	const best = [5, 4, 3, 2, 1.2]
		.map((gap) => fitted(names, run, [wide, long], gap, asked.lie))
		.find((it) => it.parcels.length === close.parcels.length);
	const { parcels, left } = best ?? close;
	const [x1, z1] = [
		Math.max(0, ...parcels.map((it) => it.x + it.wide / 2)),
		Math.max(0, ...parcels.map((it) => it.z + it.long / 2)),
	];
	const [cx, cz] = [(free.x0 + free.x1) / 2, (free.z0 + free.z1) / 2];
	const moved = parcels.map((it) => ({
		...it,
		x: it.x + cx - x1 / 2,
		z: it.z + cz - z1 / 2,
	}));
	const inside = (it: Parcel) =>
		[1, -1].every((s) =>
			[1, -1].every((t) =>
				within(free.shape, [
					it.x + (s * it.wide) / 2.1,
					it.z + (t * it.long) / 2.1,
				]),
			),
		);
	return {
		parcels: moved.filter(inside),
		left: [...left, ...moved.filter((it) => !inside(it)).map((it) => it.name)],
	};
}
/** The best of some ways to fit them in, with so much between two of them. */
function fitted(
	names: readonly Apparatus[],
	run: number,
	[wide, long]: readonly [number, number],
	gap: number,
	lie: GymAsked["lie"],
) {
	const sized = (name: Apparatus): readonly [number, number] => {
		const [a, b] = name === "vault" ? [5, run] : needs[name];
		return [a + gap, b + gap];
	};
	const sizes = new Map(names.map((name) => [name, sized(name)] as const));
	const size = (name: Apparatus) => sizes.get(name)!;
	const orders = [
		[...names].sort((a, b) => size(b)[1] - size(a)[1]),
		[...names].sort(
			(a, b) => size(b)[0] * size(b)[1] - size(a)[0] * size(a)[1],
		),
		[
			...names.filter((name) => name === "floor"),
			...names.filter((name) => name === "vault"),
			...names.filter((name) => name !== "floor" && name !== "vault"),
		],
	];
	let best: { parcels: Parcel[]; left: Apparatus[]; worth: number } | undefined;
	for (const order of orders)
		for (const by of ["short", "low", "long"] as const) {
			const own = packed(order, size, [wide + gap, long + gap], by, lie);
			const used = own.parcels.reduce(
				(far, { z, long: l }) => Math.max(far, z + l / 2),
				0,
			);
			// (More of them counts most; then that they lie close together.)
			const worth = own.parcels.length * 1e4 - used;
			if (!best || worth > best.worth) best = { ...own, worth };
		}
	const { parcels, left } = best!;
	return {
		parcels: parcels.map((it) => ({
			...it,
			x: it.x - gap / 2,
			z: it.z - gap / 2,
			wide: it.wide - gap,
			long: it.long - gap,
		})),
		left,
	};
}
function packed(
	order: readonly Apparatus[],
	sized: (name: Apparatus) => readonly [number, number],
	[wide, long]: readonly [number, number],
	by: "short" | "low" | "long",
	lie: GymAsked["lie"],
) {
	let spaces: Box[] = [{ x: 0, z: 0, w: wide, l: long }];
	const parcels: Parcel[] = [];
	const left: Apparatus[] = [];
	for (const name of order) {
		const [a, b] = sized(name);
		let found: { box: Box; across: boolean; worth: number } | undefined;
		for (const space of spaces)
			for (const across of [false, true]) {
				if (lie !== "auto" && across !== (lie === "across")) continue;
				const [w, l] = across ? [b, a] : [a, b];
				if (w > space.w + 1e-6 || l > space.l + 1e-6) continue;
				const [dx, dz] = [space.w - w, space.l - l];
				const worth =
					by === "short"
						? Math.min(dx, dz)
						: by === "long"
							? Math.max(dx, dz)
							: space.z + l + space.x * 0.01;
				if (!found || worth < found.worth - 1e-6)
					found = { box: { x: space.x, z: space.z, w, l }, across, worth };
			}
		if (!found) {
			left.push(name);
			continue;
		}
		const { box, across } = found;
		parcels.push({
			name,
			x: box.x + box.w / 2,
			z: box.z + box.l / 2,
			wide: box.w,
			long: box.l,
			across,
		});
		// What is left of each space beside it, without those that lie within another.
		const cut = spaces.flatMap((it): Box[] => {
			const apart =
				box.x >= it.x + it.w - 1e-6 ||
				box.x + box.w <= it.x + 1e-6 ||
				box.z >= it.z + it.l - 1e-6 ||
				box.z + box.l <= it.z + 1e-6;
			if (apart) return [it];
			return [
				{ ...it, w: box.x - it.x },
				{ ...it, x: box.x + box.w, w: it.x + it.w - box.x - box.w },
				{ ...it, l: box.z - it.z },
				{ ...it, z: box.z + box.l, l: it.z + it.l - box.z - box.l },
			].filter(({ w, l }) => w > 0.5 && l > 0.5);
		});
		spaces = cut.filter(
			(it, i) =>
				!cut.some(
					(other, j) =>
						i !== j &&
						it.x >= other.x - 1e-6 &&
						it.z >= other.z - 1e-6 &&
						it.x + it.w <= other.x + other.w + 1e-6 &&
						it.z + it.l <= other.z + other.l + 1e-6 &&
						(j < i || it.w * it.l < other.w * other.l - 1e-6),
				),
		);
	}
	return { parcels, left };
}

const cloth = (rgb: readonly [number, number, number]): Of => ["cloth", rgb];
const blue = cloth([0.31, 0.42, 0.55]);
const sand = cloth([0.72, 0.64, 0.5]);
const grey = cloth([0.48, 0.5, 0.52]);
/** How high the boards are on which all stands at the greatest meetings. */
export const PODIUM = 0.9;

export function drawApparatus(
	out: Writer,
	shelf: Shelf,
	asked: GymAsked,
	parcels: readonly Parcel[],
) {
	const up = asked.level === "world" ? PODIUM : 0;
	for (const { name, x, z, wide, long, across } of parcels) {
		const put = ([a, b]: P): P => (across ? [x + b, z - a] : [x + a, z + b]);
		/** A slab about a place of it, from one height to another. */
		const slab = (
			[a, b]: P,
			[w, l]: readonly [number, number],
			[y0, y1]: readonly [number, number],
			of: Of,
			edge = toned(of, 0.84),
		) => {
			const [p, q] = [put([a - w / 2, b - l / 2]), put([a + w / 2, b + l / 2])];
			const low = [Math.min(p[0], q[0]), y0, Math.min(p[1], q[1])] as const;
			const high = [Math.max(p[0], q[0]), y1, Math.max(p[1], q[1])] as const;
			out.box(low, high, edge, "dt");
			out.box(low, high, of, "dlrbf");
		};
		const [w, l] = across ? [long, wide] : [wide, long];
		if (up) {
			slab([0, 0], [w - 0.5, l - 0.5], [0, up], grey, [
				"plaster",
				[0.24, 0.3, 0.4],
			]);
			// Steps up to it, in the middle of a long side.
			for (const k of [0, 1, 2])
				slab(
					[w / 2 - 0.25 + 0.15 + k * 0.3, 0],
					[0.3, 1.6],
					[0, up * (0.75 - k * 0.25)],
					toned(grey, 0.85),
				);
		}
		const stand = (
			thing: string,
			values: Record<string, number | string>,
			at: P,
			turn = 0,
			y = 0,
		) => {
			const [px, pz] = put(at);
			shelf.stand(
				thing,
				values,
				"sport",
				[px, up + y, pz],
				turn + (across ? Math.PI / 2 : 0),
			);
		};
		const under = mats[name];
		if (under) slab([0, 0], [under[0], under[1]], [up, up + under[2]], blue);
		switch (name) {
			case "floor": {
				slab([0, 0], [14, 14], [up, up + 0.12], cloth([0.34, 0.44, 0.56]));
				slab([0, 0], [12.1, 12.1], [up + 0.12, up + 0.123], white);
				slab([0, 0], [12, 12], [up + 0.12, up + 0.126], sand);
				break;
			}
			case "vault": {
				// One runs towards -z, and comes down on the mats beyond the table.
				const end = -l / 2 + 1;
				slab([0, end + 3], [2.5, 6], [up, up + 0.2], blue);
				const table = end + 6.9;
				const run = Math.min(25, l / 2 - 0.5 - table - 0.9);
				slab(
					[0, table + 0.9 + run / 2],
					[1, run],
					[up, up + 0.025],
					cloth([0.52, 0.36, 0.33]),
				);
				stand("apparatus", { kind: "vault" }, [0, table]);
				stand("apparatus", { kind: "board" }, [0, table + 1.35], 0, 0.025);
				break;
			}
			case "beam":
			case "parallel":
				stand("apparatus", { kind: name }, [0, 0]);
				break;
			case "pommel":
				stand("apparatus", { kind: name }, [0, 0], Math.PI / 2);
				break;
			default:
				// (What one swings on lies across the way that one flies.)
				stand("apparatus", { kind: name }, [0, 0]);
		}
	}
}
