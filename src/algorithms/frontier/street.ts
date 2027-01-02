/** What a street of a frontier town has besides its houses and its goods: poles with wires, boards to cross it on, a pump, and what the wind has brought. */
import {
	bar,
	board,
	type Built,
	type Frame,
	frame,
	type Of,
	quad,
	toned,
	within,
} from "../house/pieces";
import { randomOf } from "../random";
import { repeated } from "../split";
import { add, scale, sub, type V } from "../vector";
import { type Chance, IRON, lathe, rod, staves, WOOD } from "./goods";
import { GREY, RAW } from "./trades";

/** How high such a pole is: its wires go over the roofs of the porches; its two arms, down from there; and how far out on them the wires are. */
export const POLE = 8.2;
const [ARMS, OUT] = [[0.35, 0.85], 0.62] as const;

/** A pole for the telegraph, its wires along z. */
export function pole(out: Built, f: Frame, seed: number) {
	const wood: Of = {
		stuff: "old-wood",
		tint: toned([0.36, 0.3, 0.24], 0.94 + 0.03 * (seed % 5)),
		seed: (seed * 41) % 256,
	};
	staves(
		out,
		f,
		[0, -0.1, 0],
		[
			[0.14, 0],
			[0.085, POLE + 0.04],
			[0.001, POLE + 0.1],
		],
		wood,
		9,
	);
	for (const down of ARMS) {
		const y = POLE - down;
		board(out, f, [-0.78, y - 0.05, 0.075], [0.78, y + 0.05, 0.15], wood);
		for (const side of [-1, 1]) {
			bar(
				out,
				f,
				[side * 0.05, y - 0.42, 0.11],
				[side * 0.42, y - 0.04, 0.11],
				0.03,
				0.02,
				IRON,
			);
			lathe(
				out,
				f,
				[side * OUT, y + 0.05, 0.11],
				[
					[0.02, 0],
					[0.045, 0.02],
					[0.03, 0.09],
					[0.001, 0.12],
				],
				{ stuff: "paint", tint: [0.4, 0.5, 0.47], seed: 2 },
				7,
			);
		}
	}
}
/** The wires from one such pole to the next: they hang down a little between them. */
export function wires(out: Built, a: V, b: V) {
	const f = frame([0, 0, 0]);
	const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
	const across: V = [-(b[2] - a[2]) / long, 0, (b[0] - a[0]) / long];
	const parts = 8;
	for (const down of ARMS)
		for (const side of [-1, 1]) {
			const at = (k: number): V => {
				const t = k / parts;
				const [x, y, z] = add(
					add(a, scale(sub(b, a), t)),
					scale(across, side * OUT),
				);
				return [x, y + POLE - down + 0.14 - 0.1 * long * t * (1 - t) * 0.42, z];
			};
			for (let k = 0; k < parts; k++)
				rod(out, f, at(k), at(k + 1), 0.009, IRON, { sides: 3 });
		}
}

/** Boards laid level with the street, for whoever will not go through its mud: `long` along x, `deep` along z. */
export function crossing(
	out: Built,
	f: Frame,
	long: number,
	deep: number,
	seed: number,
) {
	const chance = randomOf(seed, 27);
	const { many: rows, each } = repeated(deep, 0.26);
	for (let row = 0; row < rows; row++)
		for (let x = -long / 2 - 2 * chance(); x < long / 2;) {
			const to = x + 2.4 + 1.6 * chance();
			const [a, b] = [Math.max(x, -long / 2), Math.min(to, long / 2)];
			x = to;
			// (One is gone here and there: no more than its place is left.)
			if (b - a < 0.3 || chance() < 0.05) continue;
			const from = chance() < 0.15 ? RAW : GREY;
			const z = -deep / 2 + row * each;
			const own = within(
				f,
				[(a + b) / 2, 0.012 + 0.006 * chance(), z + each / 2],
				0.012 * (chance() - 0.5),
			);
			board(
				out,
				own,
				[-(b - a) / 2 + 0.01, -0.06, -each / 2 + 0.014],
				[(b - a) / 2 - 0.01, 0, each / 2 - 0.014],
				{
					stuff: "old-wood",
					tint: toned(from, 0.62 + 0.3 * chance()),
					seed: Math.floor(chance() * 256),
				},
				{ but: "d" },
			);
		}
}

/** A pump that one works by hand, on a floor of boards. */
export function pump(out: Built, f: Frame, _: Chance, tone: number) {
	const wood: Of = { ...WOOD, tint: toned([0.42, 0.35, 0.27], tone) };
	for (let k = 0; k < 3; k++)
		board(
			out,
			f,
			[-0.3 + k * 0.2, 0, -0.3],
			[-0.106 + k * 0.2, 0.06, 0.3],
			{ ...wood, seed: 20 + k * 31 },
			{ but: "d" },
		);
	const iron: Of = { stuff: "old-paint", tint: [0.25, 0.32, 0.28], seed: 70 };
	lathe(
		out,
		f,
		[0, 0.06, -0.05],
		[
			[0.12, 0],
			[0.12, 0.03],
			[0.055, 0.05],
			[0.05, 0.62],
			[0.09, 0.66],
			[0.09, 0.94],
			[0.1, 0.95],
			[0.03, 1.04],
			[0.001, 1.05],
		],
		iron,
		10,
	);
	rod(out, f, [0, 0.8, 0.03], [0, 0.83, 0.2], 0.032, iron, { sides: 7 });
	rod(out, f, [0, 0.83, 0.19], [0, 0.72, 0.25], 0.03, iron, { sides: 7 });
	bar(out, f, [0, 1.06, -0.05], [0, 1.18, -0.05], 0.03, 0.03, IRON);
	bar(out, f, [0, 1.17, 0.02], [0, 1.12, -0.24], 0.03, 0.02, IRON);
	bar(out, f, [0, 1.12, -0.24], [0, 0.72, -0.34], 0.03, 0.02, IRON);
}
/** A dry bush that the wind has torn off and rolled here. */
export function tumbleweed(out: Built, f: Frame, chance: Chance, tone: number) {
	const middle: V = [0, 0.33, 0];
	const on = (a: number, h: number, r: number): V =>
		add(middle, [
			Math.cos(a) * Math.sqrt(1 - h * h) * r,
			h * r,
			Math.sin(a) * Math.sqrt(1 - h * h) * r,
		]);
	for (let k = 0; k < 44; k++) {
		const of: Of = {
			stuff: "old-wood",
			tint: toned([0.52, 0.42, 0.28], tone * (0.75 + 0.4 * chance())),
			seed: 11,
		};
		let [a, h] = [chance() * 2 * Math.PI, 1.8 * (chance() - 0.5)];
		const [da, dh] = [0.5 + 0.5 * chance(), 0.9 * (chance() - 0.5)];
		let before = on(a, h * 0.5, 0.1 + 0.1 * chance());
		for (let i = 1; i < 4; i++) {
			a += da * (k % 2 ? 1 : -1);
			h = Math.max(-0.95, Math.min(0.95, h + dh));
			const next = on(a, h, 0.16 + 0.055 * i);
			rod(out, f, before, next, 0.0055 - 0.001 * i, of, { sides: 3 });
			before = next;
		}
	}
}
/** A tuft of what grows where nobody treads: `green` as sage is, or dry. */
export const tuft =
	(green: boolean) => (out: Built, f: Frame, chance: Chance, tone: number) => {
		const many = green ? 34 : 22;
		for (let k = 0; k < many; k++) {
			const a = k * 2.4 + chance();
			const lean = (green ? 0.24 : 0.17) * Math.sqrt(chance());
			const high = (green ? 0.42 : 0.3) * (0.55 + 0.45 * chance());
			const [c, s] = [Math.cos(a), Math.sin(a)];
			const foot: V = [c * 0.07 * chance(), -0.01, s * 0.07 * chance()];
			const wide = green ? 0.022 : 0.009;
			const of: Of = {
				stuff: green ? "leaves" : "straw",
				tint: toned(
					green ? [0.42, 0.44, 0.34] : [0.58, 0.49, 0.32],
					tone * (0.75 + 0.45 * chance()),
				),
				seed: 40,
			};
			const at = (t: number, side: number): V => [
				foot[0] + c * lean * t * t - s * side * wide * (1 - 0.7 * t),
				foot[1] + high * t * (1 - 0.15 * t),
				foot[2] + s * lean * t * t + c * side * wide * (1 - 0.7 * t),
			];
			for (const [from, to] of [
				[0, 0.55],
				[0.55, 1],
			] as const) {
				const four = [
					at(from, -1),
					at(from, 1),
					at(to, 1),
					at(to, -1),
				] as const;
				quad(out, f, four, of);
				quad(out, f, [four[1], four[0], four[3], four[2]], of);
			}
		}
	};
