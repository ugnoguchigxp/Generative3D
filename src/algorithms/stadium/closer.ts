/** What the field's own things have when one stands beside them: numbers on the fence, a score in the wall, shelves, seats, ladders. */
import type { V } from "../vector";
import {
	facing,
	type Of,
	toned,
	type Where,
	type Writer,
} from "../venue/writer";
import { type Field, fenceAt } from "./field";
import { type Board, both, type Mast } from "./fittings";
import { digits } from "./gate";
import { chalk, coal, iron, pad, pale, pane } from "./looks";
import { away, type P } from "./ring";
import { beside } from "./turf";
import type { StadiumAsked } from "./values";

const wood: Of = ["wood", [0.5, 0.42, 0.34]];
/** The distances on the fence, in metres, and in a very high wall a score that is changed by hand. */
function onFence(out: Writer, asked: StadiumAsked, { fence }: Field) {
	const yellow: Of = ["plaster", [0.82, 0.74, 0.42]];
	const faced = (
		degrees: number,
		out2 = 0.02,
	): { where: Where; high: number; far: number } | undefined => {
		const a = (degrees * Math.PI) / 180;
		const way = (by: number): P => [Math.sin(a + by), -Math.cos(a + by)];
		const at = (by: number): P => {
			const n = way(by);
			const far = fenceAt(fence, n);
			return [n[0] * far, n[1] * far];
		};
		const [p, q, m] = [at(-0.004), at(0.004), at(0)];
		const n: P = [-(q[1] - p[1]), q[0] - p[0]];
		const s = n[0] * m[0] + n[1] * m[1] > 0 ? -1 : 1;
		const long = Math.hypot(...n);
		if (!Number.isFinite(long) || long < 1e-6) return;
		const to: P = [(s * n[0]) / long, (s * n[1]) / long];
		// (Where the fence bends, what hangs on it stands out from its middle as far as its ends need.)
		const half = 1.9 / Math.hypot(...m);
		const bent = Math.max(
			0,
			...[-half, half].map((by) => {
				const end = at(by);
				return (end[0] - m[0]) * to[0] + (end[1] - m[1]) * to[1];
			}),
		);
		return {
			where: {
				at: [m[0] + to[0] * (out2 + bent), 0, m[1] + to[1] * (out2 + bent)],
				turn: facing(to),
			},
			high: fence.reduce((best, it) =>
				away(it.at, m) < away(best.at, m) ? it : best,
			).high,
			far: Math.hypot(...m),
		};
	};
	const marks: readonly (readonly [number, number])[] = [
		[-42.5, asked.leftLine],
		[-asked.leftGapAt, asked.leftGap],
		[0, asked.centre],
		[asked.rightGapAt, asked.rightGap],
		[42.5, asked.rightLine],
	];
	for (const [degrees, metres] of marks) {
		const own = faced(degrees);
		if (!own || own.high < 1.1) continue;
		const size = Math.min(1.5, own.high * 0.46);
		digits(
			out,
			own.where,
			Math.round(metres),
			own.high > 8 ? 4.6 : (own.high - size) * 0.5,
			size,
			0,
			yellow,
		);
	}
	if (asked.fenceLeft < 8) return;
	const own = faced(-Math.max(18, asked.leftGapAt + 8), 0.03);
	if (!own) return;
	const { where } = own;
	out.block(
		where,
		[-9, 0.9, 0],
		[9, 3.9, 0.05],
		["plaster", [0.17, 0.27, 0.22]],
		"b",
	);
	for (const y of [0.9, 1.9, 2.9, 3.85])
		out.block(where, [-9, y, 0.05], [9, y + 0.05, 0.07], chalk, "b");
	for (let i = 0; i < 13; i++)
		for (const y of [1.12, 2.12]) {
			const x = -4.4 + i * 1;
			out.block(
				where,
				[x - 0.36, y, 0.05],
				[x + 0.36, y + 0.62, 0.065],
				["plaster", [0.1, 0.17, 0.14]],
				"b",
			);
			if (i !== 9)
				digits(
					out,
					{ at: where.at, turn: where.turn },
					(i * 7 + (y > 2 ? 3 : 1)) % 3,
					y + 0.08,
					0.46,
					0.066,
					chalk,
				);
		}
	out.block(where, [9.6, 0, 0], [9.66, own.high, 0.12], iron, "bd");
	out.block(where, [10.1, 0, 0], [10.16, own.high, 0.12], iron, "bd");
	for (let y = 0.3; y < own.high; y += 0.34)
		out.block(where, [9.66, y, 0.06], [10.1, y + 0.03, 0.1], iron, "blr");
}
/** What is in the benches of a big ballpark: a step, a second row, racks for the bats, shelves, a fence to lean on. */
function benches(out: Writer, { ring }: Field) {
	for (const s of [1, -1]) {
		const long = 19;
		const [a, b] = [beside(9, 0, s), beside(9 + long, 0, s)];
		const u = ring.near([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
		const { at, out: way } = ring.at(u, 0);
		const where: Where = {
			at: [at[0], 0, at[1]],
			turn: facing([-way[0], -way[1]]),
		};
		const h = long / 2;
		out.block(
			where,
			[-h + 0.4, 0.5, 0.45],
			[h - 0.4, 0.95, 0.5],
			toned(wood, 0.9),
		);
		out.block(where, [-h + 3, 0.62, 0.07], [h - 3, 0.9, 0.3], wood, "b");
		// Shelves for helmets, with a few on them.
		for (const x of [-h + 0.2, h - 2.6]) {
			for (const y of [0.9, 1.35, 1.8])
				out.block(where, [x, y, 0.06], [x + 2.4, y + 0.03, 0.36], pale, "b");
			for (let i = 0; i < 6; i++)
				for (const y of [0.93, 1.38])
					out.rod(
						at2(where, x + 0.22 + i * 0.39, y, 0.2),
						at2(where, x + 0.22 + i * 0.39, y + 0.17, 0.2),
						[0.12, 0.07],
						["plaster", [0.17, 0.2, 0.26]],
						8,
					);
		}
		for (let i = 0; i < 14; i++) {
			const x = h - 4.6 - i * 0.13;
			out.rod(
				at2(where, x, 0.12, 2.05),
				at2(where, x, 0.98, 2.22),
				[0.018, 0.034],
				i % 3 ? ["wood", [0.66, 0.53, 0.36]] : ["wood", [0.25, 0.2, 0.18]],
				6,
			);
		}
		out.block(where, [h - 6.6, 0.62, 2.08], [h - 4.4, 0.68, 2.26], coal);
		// A rail over the padded wall, a lit strip under the roof, a gutter along it.
		for (const y of [1.18])
			out.block(where, [-h, y, 2.31], [h, y + 0.04, 2.35], iron);
		for (let x = -h; x <= h + 0.01; x += long / 10)
			out.block(
				where,
				[x - 0.02, 0.95, 2.31],
				[x + 0.02, 1.18, 2.35],
				iron,
				"dt",
			);
		out.block(
			where,
			[-h + 1, 2.04, 1.1],
			[h - 1, 2.1, 1.22],
			["glow", [1, 0.96, 0.86]],
			"t",
		);
		out.block(
			where,
			[-h - 0.45, 2.16, 2.6],
			[h + 0.45, 2.36, 2.68],
			toned(pad, 1.2),
			"b",
		);
		// A tub, and the steps at each end.
		out.rod(
			at2(where, 2, 0, 0.7),
			at2(where, 2, 0.62, 0.7),
			0.17,
			["plaster", [0.72, 0.5, 0.26]],
			10,
		);
		for (const x of [-h - 0.35, h - 0.95])
			for (const [i, z] of [2.45, 2.75].entries())
				out.block(
					where,
					[x, 0, z],
					[x + 1.3, 0.2 - i * 0.1, z + 0.3],
					toned(pale, 0.95 - i * 0.05),
					"db",
				);
	}
}
const at2 = ({ at, turn }: Where, x: number, y: number, z: number): V => [
	at[0] + x * Math.cos(turn) + z * Math.sin(turn),
	at[1] + y,
	at[2] - x * Math.sin(turn) + z * Math.cos(turn),
];
/** Seats for those who wait to come on, under a bent roof; boards along the lines, without a word on them. */
function sidelines(out: Writer, asked: StadiumAsked, boards: boolean) {
	const [w, l] = [asked.pitchWide / 2, asked.pitchLong / 2];
	const off = w + Math.min(asked.side - 1.9, 4.6);
	for (const s of [1, -1]) {
		const where: Where = { at: [off, 0, s * 11], turn: -Math.PI / 2 };
		for (let i = 0; i < 13; i++) {
			const x = -4.55 + i * 0.758;
			out.block(
				where,
				[x - 0.27, 0.46, -1.08],
				[x + 0.27, 0.54, -0.5],
				["cloth", [0.2, 0.24, 0.3]],
				"d",
			);
			out.block(
				where,
				[x - 0.27, 0.54, -1.14],
				[x + 0.27, 1.28, -1],
				["cloth", [0.24, 0.29, 0.36]],
				"d",
			);
			out.block(
				where,
				[x - 0.2, 1.28, -1.12],
				[x + 0.2, 1.46, -1.03],
				["cloth", [0.24, 0.29, 0.36]],
				"d",
			);
		}
		for (let i = 0; i <= 6; i++) {
			const x = -5 + (i * 10) / 6;
			out.block(
				where,
				[x - 0.025, 0, -1.3],
				[x + 0.025, 2.1, -1.25],
				iron,
				"d",
			);
			out.block(where, [x - 0.025, 2.06, -1.3], [x + 0.025, 2.1, 0.35], iron);
		}
		out.block(where, [-5, 2.06, 0.1], [5, 2.09, 0.35], pane);
	}
	if (!boards) return;
	const tints: readonly Of[] = [
		["glow", [0.16, 0.24, 0.34]],
		["glow", [0.32, 0.38, 0.42]],
		["glow", [0.2, 0.3, 0.27]],
	];
	const row = (a: P, b: P) => {
		const long = away(a, b);
		const many = Math.round(long / 6);
		const d: P = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
		// (They look at the pitch, whose middle is 0, 0.)
		const n: P = d[1] * a[0] - d[0] * a[1] > 0 ? [-d[1], d[0]] : [d[1], -d[0]];
		for (let i = 0; i < many; i++) {
			const t = ((i + 0.5) * long) / many;
			const where: Where = {
				at: [a[0] + d[0] * t, 0, a[1] + d[1] * t],
				turn: facing(n),
			};
			const h = long / many / 2 - 0.02;
			out.block(where, [-h, 0.06, 0], [h, 0.98, 0.05], tints[i % 3]!, "b");
			out.block(where, [-h, 0, -0.12], [h, 1, 0], coal, "d");
			out.block(
				where,
				[-h * 0.5, 0.44, 0.05],
				[h * 0.5, 0.54, 0.056],
				toned(tints[i % 3]!, 1.7),
				"b",
			);
		}
	};
	const [x, z] = [
		w + Math.min(asked.side - 1.6, 4),
		l + Math.min(asked.end - 1.6, 4.6),
	];
	if (asked.side < 4 || asked.end < 4) return;
	row([-x, -l + 1], [-x, l - 1]);
	for (const s of [1, -1]) row([-w + 1, s * z], [w - 1, s * z]);
	for (const s of [1, -1]) row([x, s * 19], [x, s * (l - 1)]);
}
/** Ladders, rings and a place to stand on the towers; a frame, a way along and lamps behind the screens. */
function high(
	out: Writer,
	asked: StadiumAsked,
	masts: readonly Mast[],
	middle: P,
	boards: readonly Board[],
) {
	for (const { at, foot, high: top } of masts) {
		if (top < 26) continue;
		const where: Where = {
			at: [at[0], foot, at[1]],
			turn: facing([middle[0] - at[0], middle[1] - at[1]]),
		};
		const tall = top - foot;
		out.rod(
			at2(where, 0, 0, 0),
			at2(where, 0, 0.9, 0),
			1.25,
			toned(pale, 0.85),
			12,
		);
		for (const x of [-0.22, 0.22])
			out.block(
				where,
				[x - 0.025, 1.2, -0.95],
				[x + 0.025, tall - 1, -0.9],
				iron,
				"dt",
			);
		for (let y = 1.5; y < tall - 1; y += 0.9)
			out.block(where, [-0.2, y, -0.94], [0.2, y + 0.03, -0.91], iron, "lrb");
		for (let k = 1; k < 4; k++)
			out.rod(
				at2(where, 0, (k * tall) / 4 - 0.12, 0),
				at2(where, 0, (k * tall) / 4 + 0.12, 0),
				0.82 - k * 0.07,
				iron,
				12,
			);
		if (asked.heads === "hoop") continue;
		for (const y of [tall - 1.6, tall + 1.4]) {
			out.block(
				where,
				[-4.3, y, -0.9],
				[4.3, y + 0.06, 0.05],
				toned(iron, 0.7),
			);
			for (const h of [0.5, 1])
				out.block(
					where,
					[-4.3, y + h, -0.92],
					[4.3, y + h + 0.035, -0.88],
					iron,
				);
			for (const x of [-4.28, -2.1, 0, 2.1, 4.28])
				out.block(
					where,
					[x - 0.02, y, -0.92],
					[x + 0.02, y + 1.03, -0.88],
					iron,
					"dt",
				);
		}
		for (const x of [-3.4, 3.4])
			out.rod(
				at2(where, 0, tall - 5, 0),
				at2(where, x, tall - 1.5, 0),
				0.09,
				iron,
				6,
				false,
			);
	}
	for (const { at, turn, foot, wide, high: tall } of boards) {
		const where: Where = { at: [at[0], 0, at[1]], turn };
		const h = wide / 2;
		const rim: Of = ["metal", [0.34, 0.36, 0.39]];
		for (const [a, b] of [
			[
				[-h - 0.5, foot - 0.5],
				[h + 0.5, foot - 0.06],
			],
			[
				[-h - 0.5, foot + tall + 0.06],
				[h + 0.5, foot + tall + 0.5],
			],
		] as const)
			out.block(where, [a[0], a[1], 0], [b[0], b[1], 0.14], rim, "b");
		for (const s of [-1, 1])
			out.block(
				where,
				[s * (h + 0.28) - 0.22, foot - 0.06, 0],
				[s * (h + 0.28) + 0.22, foot + tall + 0.06, 0.14],
				rim,
				"b",
			);
		// The joints of its panels.
		const n = Math.max(2, Math.round(wide / 3));
		for (let i = 1; i < n; i++)
			out.block(
				where,
				[-h + (i * wide) / n - 0.012, foot, 0.06],
				[-h + (i * wide) / n + 0.012, foot + tall, 0.064],
				coal,
				"btd",
			);
		if (tall < 3) continue;
		out.block(
			where,
			[-h, foot - 0.45, -2.5],
			[h, foot - 0.4, -1.6],
			toned(iron, 0.7),
		);
		for (const y of [0.55, 1.05])
			out.block(
				where,
				[-h, foot - 0.45 + y, -2.52],
				[h, foot - 0.41 + y, -2.48],
				iron,
			);
		for (let i = 0; i <= n; i++) {
			const x = -h + (i * wide) / n;
			out.block(
				where,
				[x - 0.03, foot - 0.45, -2.52],
				[x + 0.03, foot + 0.64, -2.46],
				iron,
				"dt",
			);
			if (i < n)
				out.rod(
					at2(where, x, foot, -1.64),
					at2(where, x + wide / n, foot + tall, -1.64),
					0.06,
					iron,
					4,
					false,
				);
		}
	}
}
/** A round for who bats next, a tunnel's mouth, what the grounds of towns have besides. */
function town(out: Writer, asked: StadiumAsked, { ring }: Field) {
	if (asked.kind === "sandlot") {
		for (const s of [1, -1]) {
			const p = beside(6, Math.min(asked.foul - 3.4, 9), s);
			const where: Where = { at: [p[0], 0, p[1]], turn: facing([-s, -1]) };
			// A rack with bats, and a cart to draw the earth smooth.
			out.block(where, [-0.7, 0.55, -0.04], [0.7, 0.6, 0.04], wood);
			for (const x of [-0.65, 0.65])
				out.block(
					where,
					[x - 0.03, 0, -0.03],
					[x + 0.03, 0.56, 0.03],
					wood,
					"dt",
				);
			for (let i = 0; i < 6; i++)
				out.rod(
					at2(where, -0.5 + i * 0.2, 0.02, 0.3),
					at2(where, -0.5 + i * 0.2, 0.84, 0.02),
					[0.034, 0.016],
					i % 2 ? ["metal", [0.66, 0.68, 0.7]] : ["wood", [0.66, 0.53, 0.36]],
					6,
				);
		}
		const u = ring.near([0, 1e4]);
		const { at, out: way } = ring.at(u, -1.2);
		const where: Where = {
			at: [at[0], 0, at[1]],
			turn: facing([-way[0], -way[1]]),
		};
		for (let i = 0; i < 3; i++) {
			const x = -3 + i * 0.9;
			out.rod(
				at2(where, x, 0.04, 0),
				at2(where, x + 0.1, 1.9, -0.6),
				0.02,
				wood,
				5,
			);
			out.block(
				{ at: at2(where, x, 0, 0), turn: where.turn },
				[-0.45, 0, -0.05],
				[0.45, 0.09, 0.03],
				wood,
				"d",
			);
		}
	}
	if (asked.kind === "pitch")
		for (const s of [1, -1]) {
			// Goals for children, folded against the fence, and a bag of balls.
			const where: Where = {
				at: [-asked.pitchWide / 2 - 2.6, 0, s * 16],
				turn: Math.PI / 2,
			};
			for (const x of [-1.5, 1.5])
				out.rod(
					at2(where, x, 0, 0),
					at2(where, x, 2, 0),
					0.04,
					chalk,
					6,
					false,
				);
			out.rod(at2(where, -1.5, 2, 0), at2(where, 1.5, 2, 0), 0.04, chalk, 6);
			both(
				out,
				[where.at[0] - 0.02, s * 16 - 1.5],
				[where.at[0] - 0.02, s * 16 + 1.5],
				[0, 2],
				["net", [0.8, 0.82, 0.8]],
			);
		}
}
/** All of it, for whatever is played there. */
export function closer(
	out: Writer,
	asked: StadiumAsked,
	field: Field,
	masts: readonly Mast[],
	middle: P,
	boards: readonly Board[],
	big: boolean,
	event: boolean,
) {
	high(out, asked, masts, middle, boards);
	if (!event) town(out, asked, field);
	if (field.sport === "baseball" && big) {
		if (asked.fence) onFence(out, asked, field);
		benches(out, field);
	}
	if (field.sport === "football" && asked.kind !== "pitch" && !event)
		sidelines(out, asked, !asked.lanes);
}
