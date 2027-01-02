/** Draws a concert or an exhibition on the covered field: panels, stage, towers, rails, the ways down. */
import type { Mesh } from "../mesh";
import type { V } from "../vector";
import { band } from "../venue/gear";
import { dark, steel } from "../venue/looks";
import { type Lamp, truss } from "../venue/rig";
import { facing, type Of, put, toned, Writer } from "../venue/writer";
import { type Concert, COVER, type Event, type Rect } from "./event";
import type { Field } from "./field";
import { chalk, coal, lamp } from "./looks";
import { away, type P } from "./ring";
import type { Region } from "./stands";
import { Painter } from "./turf";
import { stagecraft } from "./stagecraft";
import type { StadiumAsked } from "./values";

const panel: Of = ["plaster", [0.66, 0.67, 0.66]];
const plate: Of = ["metal", [0.48, 0.49, 0.5]];
const black: Of = ["cloth", [0.1, 0.1, 0.11]];
const TOP = COVER;

/** What lies over the field. */
function covers(out: Writer, { light, heavy, lanes }: Event) {
	const paint = new Painter(out);
	for (const shape of light) {
		out.level([shape], TOP, true, panel);
		shape.forEach((a, i) => {
			const b = shape[(i + 1) % shape.length]!;
			for (const s of [1, -1])
				out.sheet(
					a,
					b,
					[0, TOP],
					[s * (b[1] - a[1]), -s * (b[0] - a[0])],
					toned(panel, 0.7),
				);
		});
		// The seams of the panels, every 6 m.
		const xs = shape.map((p) => p[0]);
		const zs = shape.map((p) => p[1]);
		const seam = toned(panel, 0.86);
		const reach = (i: 0 | 1, at: number) => {
			const met: number[] = [];
			shape.forEach((a, k) => {
				const b = shape[(k + 1) % shape.length]!;
				if (a[i] > at !== b[i] > at)
					met.push(
						a[1 - i]! + ((at - a[i]) * (b[1 - i]! - a[1 - i]!)) / (b[i] - a[i]),
					);
			});
			return met.toSorted((p, q) => p - q);
		};
		for (const [i, list] of [
			[0, xs],
			[1, zs],
		] as const)
			for (
				let at = Math.ceil(Math.min(...list) / 6) * 6;
				at < Math.max(...list);
				at += 6
			) {
				const met = reach(i, at);
				for (let k = 1; k < met.length; k += 2)
					paint.line(
						i ? [met[k - 1]!, at] : [at, met[k - 1]!],
						i ? [met[k]!, at] : [at, met[k]!],
						10.4,
						0.05,
						seam,
					);
			}
	}
	for (const shape of heavy) paint.area(shape, 10.8, plate);
	for (const lane of lanes)
		for (let i = 1; i < lane.length; i++)
			paint.line(lane[i - 1]!, lane[i]!, 11.2, 5, plate);
}
/** A flight from the walk before the first row down to the field. */
export function flights(
	out: Writer,
	{ ring }: Field,
	regions: readonly Region[],
	event: Event,
) {
	for (const { u, region } of event.stairs) {
		const deck = regions.find(
			({ name, decks }) =>
				name === region && decks[0]!.from <= u && decks[0]!.to >= u,
		)?.decks[0];
		if (!deck) continue;
		const high = deck.rows[0]!.y - 0.015;
		const { at, out: way } = ring.at(u, 0);
		const where = {
			at: [at[0], 0, at[1]] as V,
			turn: facing([-way[0], -way[1]]),
		};
		const many = Math.max(1, Math.ceil(high / 0.18));
		for (let i = 0; i < many; i++)
			out.block(
				where,
				[-1.4, 0, i * 0.28],
				[1.4, (high * (many - i)) / many, (i + 1) * 0.28],
				steel,
				"db",
			);
		for (const s of [-1.4, 1.4]) {
			out.rod(
				put(where, [s, high + 1, 0]),
				put(where, [s, 1 + high / many, many * 0.28]),
				0.03,
				chalk,
				5,
				false,
			);
			for (const t of [0, 0.5, 1])
				out.rod(
					put(where, [s, high * (1 - t), t * many * 0.28]),
					put(where, [s, high * (1 - t) + 1, t * many * 0.28]),
					0.025,
					chalk,
					5,
					false,
				);
		}
	}
}
/** How wide a way down is, for the wall that opens there. */
export const FLIGHT = 1.5;

const box = (
	out: Writer,
	{ x0, x1, z0, z1 }: Rect,
	y0: number,
	y1: number,
	of: Of,
	but = "",
) => out.box([x0, y0, z0], [x1, y1, z1], of, but);
/** Boxes of sound in a bent row, hung one under the other. */
function line(out: Writer, [x, z]: P, top: number, many: number, turn: number) {
	for (let i = 0; i < many; i++) {
		const t = i / many;
		const where = { at: [x, top - (i + 1) * 0.42, z - t * t * 1.4] as V, turn };
		out.block(
			where,
			[-0.65, 0, -0.9],
			[0.65, 0.39, 0],
			["plaster", [0.13, 0.13, 0.14]],
		);
	}
	out.rod([x, top, z - 0.4], [x, top + 1.6, z - 0.4], 0.04, steel, 4, false);
}
function concert(
	out: Writer,
	asked: StadiumAsked,
	show: Concert,
	seed: number,
): Lamp[] {
	const { stage, runway, island, desk, delays, barriers, round } = show;
	const y = asked.stageHigh;
	const wood: Of = ["wood", [0.2, 0.19, 0.19]];
	box(out, stage, y - 0.12, y, wood, "d");
	box(out, stage, 0, y - 0.12, black, "dt");
	for (const own of [runway, island])
		if (own) {
			box(out, own, 0, y - 0.35, black, "dt");
			box(out, own, y - 0.35, y - 0.25, wood, "d");
			out.box(
				[own.x0, y - 0.3, own.z1],
				[own.x1, y - 0.26, own.z1 + 0.03],
				lamp,
				"b",
			);
		}
	const wide = stage.x1 - stage.x0;
	const deep = stage.z1 - stage.z0;
	const big = wide > 20;
	const lamps: Lamp[] = [];
	const high = asked.stageRoof;
	const size = big ? 1.1 : 0.45;
	const wing = round ? 0 : Math.min(7, asked.stageWide * 0.16);
	const grey: Of = ["metal", [0.52, 0.53, 0.55]];
	if (high > y + 3) {
		const top = high - size;
		const xs = big
			? [stage.x0, stage.x1].flatMap((x) => [x])
			: [stage.x0, stage.x1];
		const posts: P[] = xs.flatMap((x): P[] => [
			[x, stage.z1 - 0.6],
			[x, stage.z0 + 0.6],
		]);
		for (const [x, z] of posts) {
			// A mast of four rods with steps between.
			const h = size / 2;
			for (const i of [-h, h])
				for (const j of [-h, h])
					out.rod(
						[x + i, 0, z + j],
						[x + i, high, z + j],
						0.06,
						grey,
						5,
						false,
					);
			const many = Math.round(high / (size * 1.5));
			for (let k = 0; k < many; k++) {
				const [a, b] = [(k * high) / many, ((k + 1) * high) / many];
				const s = k % 2 ? 1 : -1;
				for (const j of [-h, h])
					out.rod(
						[x - s * h, a, z + j],
						[x + s * h, b, z + j],
						0.035,
						grey,
						4,
						false,
					);
				for (const i of [-h, h])
					out.rod(
						[x + i, a, z - s * h],
						[x + i, b, z + s * h],
						0.035,
						grey,
						4,
						false,
					);
			}
		}
		const rows = Math.max(2, Math.round(deep / 6) + 1);
		for (let i = 0; i < rows; i++) {
			const z = stage.z0 + 0.6 + ((deep - 1.2) * i) / (rows - 1);
			truss(out, [stage.x0, top, z], [stage.x1, top, z], size, grey);
			const cans = Math.round(wide / 2.6);
			for (let k = 0; k < cans; k++) {
				const x = stage.x0 + ((k + 0.5) * wide) / cans;
				out.rod(
					[x, top - size / 2 - 0.1, z],
					[x + 0.1, top - size / 2 - 0.62, z + 0.2],
					[0.16, 0.24],
					dark,
					8,
				);
				out.rod(
					[x + 0.1, top - size / 2 - 0.62, z + 0.2],
					[x + 0.11, top - size / 2 - 0.65, z + 0.21],
					0.2,
					["glow", [1, 0.9, 0.72]],
					8,
				);
			}
		}
		for (const x of [stage.x0, stage.x1])
			truss(
				out,
				[x, top, stage.z0 + 0.6],
				[x, top, stage.z1 - 0.6],
				size,
				grey,
			);
		const sheet = {
			x0: stage.x0 - 1,
			x1: stage.x1 + 1,
			z0: stage.z0 - 1,
			z1: stage.z1 + 2,
		};
		box(out, sheet, high + 0.1, high + 0.35, black);
		if (!round) {
			// Behind, a screen over all of it; at each side one more, and the sound.
			out.box(
				[stage.x0, 0, stage.z0 - 0.2],
				[stage.x1, high - size, stage.z0],
				black,
				"d",
			);
			const s = { half: wide * 0.3, low: y + 2.2, top: high - size * 2 - 1 };
			if (s.top - s.low > 1.5)
				out.box(
					[-s.half, s.low, stage.z0],
					[s.half, s.top, stage.z0 + 0.15],
					["glow", [0.3, 0.36, 0.48]],
					"b",
				);
			for (const side of [1, -1]) {
				const x = side > 0 ? stage.x1 : stage.x0;
				if (wing > 3) {
					const [a, b] = [x + side * 0.9, x + side * (wing + 0.4)].toSorted(
						(p, q) => p - q,
					) as [number, number];
					out.box(
						[a, 0, stage.z1 - 3],
						[b, high * 0.9, stage.z1 - 2.7],
						black,
						"d",
					);
					out.box(
						[a + 0.3, high * 0.34, stage.z1 - 2.7],
						[b - 0.3, high * 0.84, stage.z1 - 2.55],
						["glow", [0.34, 0.32, 0.45]],
						"b",
					);
				}
				line(
					out,
					[x + side * 0.4, stage.z1 + 1.4],
					high - 1.6,
					big ? 14 : 5,
					0,
				);
				for (let i = 0; i < (big ? 4 : 2); i++)
					out.box(
						[x - side * (i * 1.3 + 0.6) - 0.6, 0, stage.z1 + 0.15],
						[x - side * (i * 1.3 + 0.6) + 0.6, 0.9, stage.z1 + 1],
						["plaster", [0.13, 0.13, 0.14]],
						"d",
					);
			}
		} else
			for (const [sx, sz, turn] of [
				[1, 1, Math.PI / 4],
				[1, -1, (3 * Math.PI) / 4],
				[-1, -1, (-3 * Math.PI) / 4],
				[-1, 1, -Math.PI / 4],
			] as const)
				line(
					out,
					[sx * (wide / 2 + 0.4), (stage.z0 + stage.z1) / 2 + (sz * deep) / 2],
					high - 1.6,
					10,
					turn,
				);
		for (const x of [-0.28, 0, 0.28])
			lamps.push({
				of: "stage",
				at: [x * wide, high - size - 1, stage.z1 - 1],
				to: [x * wide * 0.7, y, (stage.z0 + stage.z1) / 2],
				colour: [1, 0.86, 0.7],
				strength: high * high * 320,
				spread: 0.7,
			});
	}
	// The band has the same things as in a hall.
	band(
		out,
		{
			half: Math.min(wide / 2, 9),
			back: round
				? (stage.z0 + stage.z1) / 2 - 4
				: Math.max(stage.z0 + 1, stage.z1 - 13),
			from: stage.z1 - 1,
			y,
		},
		seed,
		big,
	);
	// Where it is mixed: a low stand with a roof on four posts, seen over by those behind.
	box(out, desk, TOP, 0.6, black, "d");
	for (const x of [desk.x0, desk.x1])
		for (const z of [desk.z0, desk.z1])
			out.rod([x, 0, z], [x, 3.4, z], 0.06, steel, 6, false);
	box(out, desk, 3.4, 3.6, black);
	out.box(
		[desk.x0 + 0.6, 0.6, desk.z0 + 0.8],
		[desk.x1 - 0.6, 1.45, desk.z0 + 1.7],
		coal,
		"d",
	);
	for (const [x, z] of delays) {
		const tall = Math.min(15, Math.max(9, high * 0.6));
		for (const i of [-1.2, 1.2])
			for (const j of [-1.2, 1.2])
				out.rod([x + i, 0, z + j], [x + i, tall, z + j], 0.05, steel, 5, false);
		for (let k = 1; k < 5; k++)
			for (const s of [-1.2, 1.2]) {
				out.rod(
					[x - 1.2, (k * tall) / 5, z + s],
					[x + 1.2, (k * tall) / 5, z + s],
					0.03,
					steel,
					4,
					false,
				);
				out.rod(
					[x + s, (k * tall) / 5, z - 1.2],
					[x + s, (k * tall) / 5, z + 1.2],
					0.03,
					steel,
					4,
					false,
				);
			}
		line(out, [x, z + 1.5], tall - 0.3, 7, 0);
	}
	for (const [a, b] of barriers) {
		const long = away(a, b);
		if (long < 0.3) continue;
		const where = {
			at: [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2] as V,
			turn: Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
		};
		out.block(
			where,
			[-long / 2, 0.1, -0.03],
			[long / 2, 1.1, 0.03],
			["metal", [0.6, 0.61, 0.62]],
			"d",
		);
	}
	return lamps;
}

/** A chair of the thousands on the field, as plain as it may be: those of a hall have ten times its faces. */
export function chairShape(near = true): Mesh {
	const out = new Writer();
	const of: Of = ["plaster", [0.3, 0.31, 0.34]];
	if (!near) {
		// (A few rows off it is a seat and a back.)
		out.box([-0.21, 0.42, -0.2], [0.21, 0.45, 0.2], of, "blrdf");
		out.box([-0.21, 0.42, -0.24], [0.21, 0.84, -0.21], of, "dlrt");
		return out.mesh();
	}
	out.box([-0.21, 0.42, -0.2], [0.21, 0.45, 0.2], of, "b");
	out.box([-0.21, 0.55, -0.24], [0.21, 0.84, -0.21], of, "dlr");
	for (const x of [-0.19, 0.19])
		for (const way of [1, -1])
			out.face(
				[
					[x, 0, -0.22],
					[x, 0.84, -0.22],
					[x, 0.84, -0.18],
					[x, 0, 0.18],
				],
				[way, 0, 0],
				["metal", [0.45, 0.46, 0.48]],
			);
	return out.mesh();
}
export function drawEvent(
	out: Writer,
	asked: StadiumAsked,
	field: Field,
	regions: readonly Region[],
	event: Event,
	seed: number,
): Lamp[] {
	covers(out, event);
	flights(out, field, regions, event);
	if (event.use === "exhibition") return [];
	if (asked.detail === "fine") stagecraft(out, asked, event);
	return concert(out, asked, event, seed);
}
