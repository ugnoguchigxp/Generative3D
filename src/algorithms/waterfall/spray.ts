import { randomOf } from "../random";
import type { V } from "../vector";
import { G } from "./flow";
import type { WaterfallForm } from "./kinds";
import type { Foot } from "./pool";
import type { Column } from "./sheet";

/**
 * Water in the air round a fall. `jet`: where it strikes, a sheaf of drops is thrown up and comes down again as a stone would.
 * `wisp`: a piece torn off what falls, that the air holds back and pulls to threads. `bank`: mist that lies low over the foot
 * and creeps outward. `veil`: what of that rises over the fall and goes with the wind.
 */
export type Spray = {
	how: "jet" | "wisp" | "bank" | "veil";
	at: V;
	/** Metres a second at first. */
	fast: V;
	/** Metres across, how many seconds it lasts, how thick it is, 0 to 1, and a chance of its own. */
	wide: number;
	lasts: number;
	thick: number;
	turn: number;
};

/** Kilograms in a cubic metre of water. */
const WEIGHS = 1000;
/** So many of each kind at most: one sees through all that lie one behind another, and each is drawn. */
const MOST = { jet: 90, wisp: 240, bank: 130, veil: 56, plume: 130 } as const;
/** Spray that hangs in the air sinks no faster than this. */
const SINKS = 7;

/** How thick the spray is, 0 to 1: by what comes down on each metre of the foot in a second, which goes from a kilowatt in a garden to some megawatts. */
export function strength(
	foot: readonly Foot[],
	{ flow, high }: Pick<WaterfallForm, "flow" | "high">,
) {
	const long = Math.max(1e-3, foot.at(-1)!.u);
	// (What has run down over rock comes as if it had fallen a few metres. The air holds up lumps, of which this knows less.)
	const wet = foot.filter(({ hard }) => hard > 0);
	const fast = wet.reduce((sum, one) => sum + one.fast, 0) / (wet.length || 1);
	const fell = Math.min(high, (1.35 * fast ** 2) / (2 * G));
	const watts = Math.max(1, (WEIGHS * G * flow * fell) / long);
	return Math.min(1, Math.max(0, 0.26 * (Math.log10(watts) - 2.9)));
}

/** Where water strikes: at the foot, and on the rock that stands in its way. */
type Strike = {
	at: V;
	out: readonly [number, number];
	fast: number;
	hard: number;
};
function strikesOf(
	columns: readonly Column[],
	foot: readonly Foot[],
	high: number,
) {
	const out: Strike[] = [];
	columns.forEach(({ way, to }, i) => {
		const { hard, fast, x, z, nx, nz } = foot[i]!;
		if (hard <= 0.04) return;
		if (fast > 2) out.push({ at: [x, 0, z], out: [nx, nz], fast, hard });
		way.forEach((it, k) => {
			const before = way[k - 1];
			if (!before || before.touch || !it.touch || it.y < 0.03 * high) return;
			const f = to(high - it.y);
			out.push({
				at: [f.x + f.nx * it.out, it.y, f.z + f.nz * it.out],
				out: [f.nx, f.nz],
				fast: Math.hypot(...before.fast),
				hard,
			});
		});
	});
	return out;
}

export function sprayOf(
	columns: readonly Column[],
	foot: readonly Foot[],
	form: WaterfallForm,
	seed: number,
): Spray[] {
	const random = randomOf(seed, 113);
	const {
		high,
		mist: [much, tall],
	} = form;
	const strong = Math.min(1, strength(foot, form) * much);
	if (strong <= 0) return [];
	const strikes = strikesOf(columns, foot, high);
	const wet = foot.filter(({ hard }) => hard > 0.04);
	if (!wet.length || !strikes.length) return [];
	const long = Math.max(0.1, wet.at(-1)!.u - wet[0]!.u);
	const out: Spray[] = [];
	/** One of `list` for each of `many`, evenly along it. */
	const each = <T>(list: readonly T[], many: number, lay: (one: T) => void) => {
		for (let i = 0; i < many; i++)
			lay(
				list[
					Math.min(
						list.length - 1,
						Math.floor(((i + random()) / many) * list.length),
					)
				]!,
			);
	};

	// As high as a small part of what it fell; the lower that was, the larger the part.
	const thrown = (fast: number) => 0.13 * ((fast * fast) / (2 * G)) ** 0.86;
	const each1 = Math.max(
		0.5,
		thrown(Math.max(...strikes.map(({ fast }) => fast))),
	);
	each(
		strikes,
		Math.min(MOST.jet, Math.max(12, Math.ceil((long / each1) * 9))),
		(it) => {
			const up =
				Math.sqrt(2 * G * thrown(it.fast)) * (0.55 + 0.75 * random() ** 1.6);
			const lean = up * (0.25 + 0.5 * random());
			const side = (random() - 0.5) * up * 0.7;
			out.push({
				how: "jet",
				at: it.at,
				fast: [
					it.out[0] * lean - it.out[1] * side,
					up,
					it.out[1] * lean + it.out[0] * side,
				],
				wide: (2.4 * up * up) / G,
				lasts: (1.7 * up) / G,
				thick: Math.min(1, 0.6 + 0.6 * strong) * (0.4 + 0.6 * it.hard),
				turn: random(),
			});
		},
	);

	// (Off its edges before all: there the air has hold of it.)
	const falls = columns.flatMap(({ way, to, at }, i) => {
		const own = foot[i]!.hard;
		if (own <= 0.04) return [];
		const edge = [3, -3].some((k) => !((foot[i + k]?.hard ?? 0) > 0.04));
		return way
			.filter(
				({ broken, touch, y }) => broken > 0.35 && !touch && y > 0.06 * high,
			)
			.filter((_, k) => k % 3 === 0 && (edge || k % 9 === 0))
			.map((it) => ({ it, to, u: at.u, own }));
	});
	const size = Math.min(1.3, Math.max(0.08, high / 60));
	const middle = (wet[0]!.u + wet.at(-1)!.u) / 2;
	if (falls.length)
		each(
			falls,
			Math.round(MOST.wisp * Math.min(1, strong * 1.4)),
			({ it, to, u, own }) => {
				const f = to(high - it.y);
				const aside =
					Math.sign(u - middle) *
					Math.min(1, Math.abs(u - middle) / (0.3 * long)) *
					(0.4 + 1.2 * random()) *
					size;
				const ahead = it.fast[0] * (0.7 + 0.8 * random());
				const wide = size * (0.8 + 2 * random() ** 1.5);
				const down = it.fast[1] * 0.9;
				out.push({
					how: "wisp",
					at: [
						f.x + f.nx * (it.out + 0.3 * size),
						it.y,
						f.z + f.nz * (it.out + 0.3 * size),
					],
					fast: [
						f.nx * ahead - f.nz * aside,
						-down,
						f.nz * ahead + f.nx * aside,
					],
					wide,
					lasts: Math.min(
						2.2,
						0.3 + it.y / (0.5 * (down + SINKS)),
						0.9 + 1.4 * random(),
					),
					thick: (0.3 + 0.5 * strong) * (0.5 + 0.5 * own),
					turn: random(),
				});
			},
		);

	// (No larger than there is water for: a thin fall makes many small ones.)
	const most = 1.3 * long + 0.22 * Math.min(high, 100);
	const bank = Math.min(most, high * (0.16 + 0.42 * strong));
	each(
		wet,
		Math.min(MOST.bank, Math.max(34, Math.ceil((long / bank) * 14))),
		(f) => {
			const own = bank * (0.35 + 1.05 * random() ** 1.4);
			const goes = own * (0.1 + 0.16 * random());
			const side = goes * 3 * (random() - 0.5);
			const off = own * (0.6 * random() - 0.08);
			const beside = own * 0.7 * (random() - 0.5);
			out.push({
				how: "bank",
				at: [
					f.x + f.nx * off - f.nz * beside,
					0,
					f.z + f.nz * off + f.nx * beside,
				],
				fast: [
					f.nx * goes - f.nz * side,
					own * 0.05,
					f.nz * goes + f.nx * side,
				],
				wide: own,
				lasts: 4 + 4 * random(),
				// (What is small is thick, and what has spread is thin.)
				thick: Math.min(
					1,
					(0.4 + 0.75 * strong) * (0.5 + 0.5 * f.hard) * (bank / own) ** 0.8,
				),
				turn: random(),
			});
		},
	);
	const veil = Math.min(
		1.6 * most,
		high * (0.34 + 0.5 * strong) * Math.max(0.25, tall),
	);
	if (strong > 0.12)
		each(
			wet,
			Math.min(MOST.veil, Math.max(9, Math.ceil((long / veil) * 5))),
			(f) => {
				const own = veil * (0.7 + 0.6 * random());
				const off = own * 0.35 * random();
				out.push({
					how: "veil",
					at: [f.x + f.nx * off, own * 0.3, f.z + f.nz * off],
					fast: [
						f.nx * own * 0.04 + own * 0.03,
						own * 0.075,
						f.nz * own * 0.04,
					],
					wide: own,
					lasts: 11 + 7 * random(),
					thick: Math.min(1, 0.08 + 0.8 * strong ** 2) * (0.6 + 0.4 * f.hard),
					turn: random(),
				});
			},
		);
	// Where a great fall comes round from three sides all their mist runs together, and stands far over it as a plume.
	const [first, last] = [wet[0]!, wet.at(-1)!];
	const round = 1 - Math.hypot(last.x - first.x, last.z - first.z) / long;
	const plume =
		long > 3 * high
			? Math.round(MOST.plume * Math.max(0, round) * strong ** 3)
			: 0;
	if (plume >= 4) {
		const inner = wet.slice(
			Math.floor(wet.length * 0.35),
			Math.ceil(wet.length * 0.65),
		);
		each(inner, plume, (f) => {
			const own = high * tall * (1 + 1.1 * random());
			const off = own * 1.1 * random();
			out.push({
				how: "veil",
				at: [f.x + f.nx * off, own * 0.3, f.z + f.nz * off],
				fast: [own * 0.03, own * (0.07 + 0.06 * random()), 0],
				wide: own,
				lasts: 15 + 9 * random(),
				thick: 1,
				turn: random(),
			});
		});
	}
	return out;
}
