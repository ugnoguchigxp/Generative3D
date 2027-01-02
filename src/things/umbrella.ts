import {
	line,
	meshOf,
	post,
	rounds,
	solid,
	type Solid,
	spun,
	swept,
} from "../algorithms/solid";
import { corner, four } from "../algorithms/solid/pieces";
import {
	add,
	clamp,
	cross,
	dot,
	mix,
	scale,
	sub,
	unit,
	type V,
} from "../algorithms/vector";
import { type Part, thing } from "./kit/thing";

const TAU = Math.PI * 2;
/** How thick its cloth is, and how far from the middle that begins at its top. */
const [CLOTH, NECK] = [0.0012, 0.0075];
/** How far its tip goes up over its cloth, and how much of the stick a hand has. */
const [TIP, HAND] = [0.055, 0.115];
/** Where on a rib the stay from the runner is made fast, as a share of the rib. */
const STAY = 0.48;
/** How the ribs of a shut one stand off the stick, in radians, and how far the folds are wound round it. */
const [SHUT, WOUND] = [0.018, 1.7];
/** Steps by which the ribs are added up. */
const FINE = 48;

export const umbrella = thing({
	means:
		"An umbrella, open, shut or in between, that stands upright on its handle: of cloth or clear film on ribs of steel, or of oiled paper on many ribs of bamboo as in old Japan and China",
	values: {
		kind: {
			means:
				"what it is like: cloth pulled tight over a few ribs of steel, or paper on many ribs of split bamboo",
			usual: "cloth",
			of: ["cloth", "paper"],
		},
		open: {
			means:
				"how far it is open: 0 shut, its folds wound round the stick, 1 all open",
			usual: 1,
			least: 0,
			most: 1,
		},
		wide: {
			means:
				"how wide it is from rib to rib across its middle when it is all open",
			usual: 1.04,
			least: 0.6,
			most: 1.6,
		},
		long: {
			means:
				"how long it is from its handle to its tip; longer all the same if its cloth would reach the hand when shut",
			usual: 0.9,
			least: 0.6,
			most: 1.3,
		},
		dome: {
			means:
				"how deep it is: 0 a flat cone as those of paper are, 1 a deep bell that comes down round the head",
			usual: 0.45,
			least: 0,
			most: 1,
		},
		ribs: {
			means:
				"how many ribs it has: 8 as is usual, 16 or 24 for a stately one, 36 and more for one of paper",
			usual: 8,
			least: 6,
			most: 48,
		},
		handle: {
			means:
				"what its handle is like: bent round to hang it on an arm, straight, or a ball",
			usual: "crook",
			of: ["crook", "straight", "ball"],
		},
		stuff: {
			means: "what its cloth or its paper is of; film is what one sees through",
			usual: "umbrella",
			of: [
				"umbrella",
				"wool-wine",
				"wool-green",
				"cushion-red",
				"clay-red",
				"cotton",
				"linen",
				"paper",
				"kraft",
				"print-dark",
				"film",
			],
		},
		pattern: {
			means:
				"where the other colour is: nowhere, along its edge, in a ring round it as a snake's eye, or on every other panel",
			usual: "plain",
			of: ["plain", "edge", "ring", "panels"],
		},
		trim: {
			means: "what that other colour is of",
			usual: "cotton",
			of: [
				"cotton",
				"paper",
				"umbrella",
				"wool-wine",
				"clay-red",
				"print-dark",
			],
		},
		stick: {
			means: "what its stick is of",
			usual: "steel",
			of: ["steel", "black-steel", "walnut", "beech", "bamboo"],
		},
		grip: {
			means: "what its handle is of",
			usual: "walnut",
			of: ["walnut", "beech", "bamboo", "dark-plastic", "white-plastic"],
		},
	},
	make({
		kind,
		open,
		wide,
		long,
		dome,
		ribs: asked,
		handle,
		stuff,
		pattern,
		trim,
		stick: of,
		grip,
	}) {
		const paper = kind === "paper";
		// (Every other panel is of the other colour only if they are even.)
		const ribs =
			pattern === "panels" ? Math.round(asked / 2) * 2 : Math.round(asked);
		/** The way of a rib from straight down, all open: at its top, and how much steeper it is at its end. */
		const [top, steeper] = [mix(1.2, 1.48, dome), dome * 0.95];
		/** The same as far open as it is, `s` along it. */
		const way = (s: number, u: number) => mix(SHUT, top - steeper * s, u);
		/** How far out and how far down a rib one metre long has gone, at each step. */
		const traced = (u: number) => {
			const at = [[0, 0]];
			for (let i = 0; i < FINE; i++) {
				const [out, down] = at[i] as [number, number];
				const a = way((i + 0.5) / FINE, u);
				at.push([out + Math.sin(a) / FINE, down + Math.cos(a) / FINE]);
			}
			return (s: number): readonly [out: number, down: number] => {
				const i = Math.min(FINE - 1, Math.floor(clamp(s) * FINE));
				const [a, b] = [at[i]!, at[i + 1]!];
				const t = clamp(s) * FINE - i;
				return [mix(a[0]!, b[0]!, t), mix(a[1]!, b[1]!, t)];
			};
		};
		const [whole, now] = [traced(1), traced(open)];
		const rib = (wide / 2 - NECK) / whole(1)[0];
		/** A bent handle goes down so far below the straight part that a hand has. */
		const [r, bow] = [paper ? 0.0115 : 0.0068, 0.036];
		const hold = Math.max(r + 0.0045, 0.0115);
		const foot =
			handle === "crook" ? bow + hold : handle === "ball" ? 0.044 : 0.004;
		const clear = foot + HAND + 0.03;
		const peak = Math.max(long - TIP, clear + rib * 1.02);

		const [stick, held, metal, bones, one, other] = Array.from(
			{ length: 6 },
			solid,
		) as [Solid, Solid, Solid, Solid, Solid, Solid];
		const pole = (out: Solid, from: number, to: number, thick: number) =>
			post(out, [0, from, 0], [0, to, 0], [thick, thick], {
				sides: 12,
				bevel: 0.001,
			});
		pole(stick, foot + 0.01, peak + 0.012, r * 2);
		// Its tip, and what the cloth is made fast under.
		spun(
			paper ? held : metal,
			rounds([
				[0, peak - 0.004],
				[0.0165, peak - 0.004],
				[0.0155, peak + 0.007, 0.003],
				[0.0055, peak + 0.014],
				[0.0035, peak + TIP, 0.0015],
				[0, peak + TIP],
			]),
			16,
		);
		if (handle === "crook")
			swept(
				held,
				line([
					[0, foot + HAND, 0],
					[0, foot + HAND * 0.5, 0],
					[0, foot, 0],
					...[0.25, 0.5, 0.75, 1].map((t): V => {
						const a = Math.PI * t;
						return [0, foot - bow * Math.sin(a), bow - bow * Math.cos(a)];
					}),
					[0, foot + 0.02, bow * 2],
				]),
				[hold * 2, hold * 2],
				{ up: [1, 0, 0], rows: 26, sides: 12 },
			);
		else {
			spun(
				held,
				rounds([
					[0, foot - 0.004 + (handle === "ball" ? -0.04 : 0)],
					...(handle === "ball"
						? ([
								[0.013, 0, 0.004],
								[0.021, 0.012, 0.009],
								[0.021, 0.026, 0.009],
								[hold * 0.8, 0.04, 0.005],
							] as const)
						: ([[hold * 1.05, 0, 0.004]] as const)),
					[hold, foot + HAND, 0.003],
					[0, foot + HAND],
				]),
				18,
			);
		}

		/** How hollow its hem is cut between the ribs, or it would flap; paper is cut straight. */
		const hollow = paper ? 0 : 0.055 * Math.min(1, 10 / ribs);
		/** A place of its cloth: `s` along the ribs, `f` from one rib to the next, lying `off` it. */
		const place = (k: number, s: number, f: number): V => {
			const between = Math.sin(Math.PI * f);
			const far = s * (1 - hollow * open * between * s ** 3);
			const [out, down] = now(far);
			const each = TAU / ribs;
			// From rib to rib it is pulled straight; what is slack is laid in a fold, and that wound round the stick.
			const flat = Math.cos(each / 2) / Math.cos(each * (f - 0.5));
			const slack = (1 - open) ** 1.6 * between;
			const full = (whole(far)[0] * rib * each) / 2;
			const fold = slack * Math.min(0.03, full * 0.3);
			const far0 = NECK + out * rib;
			const round = far0 * mix(1, flat, open) + fold;
			const turn =
				each * (k + f) +
				(1 - open) ** 4 *
					between *
					Math.min(WOUND, (full / 0.03) * 0.8) *
					(0.25 + 0.75 * s);
			return [
				Math.cos(turn) * round,
				peak - down * rib - 0.008 * open * between * s,
				Math.sin(turn) * round,
			];
		};
		const ALONG = 10;
		const ACROSS = ribs > 24 ? 2 : ribs > 12 ? 4 : 6;
		/** Both sides of one panel, from `a` to `b` along the ribs. */
		const panel = (out: Solid, k: number, a: number, b: number) => {
			const rows = Math.max(1, Math.round((b - a) * ALONG));
			const h = 1e-3;
			for (const side of [1, -1]) {
				let last: number[] = [];
				for (let j = 0; j <= rows; j++) {
					const s = mix(a, b, j / rows);
					const row: number[] = [];
					for (let i = 0; i <= ACROSS; i++) {
						const f = i / ACROSS;
						const [s0, f0] = [clamp(s, h, 1 - h), clamp(f, h, 1 - h)];
						const along = sub(place(k, s0 + h, f0), place(k, s0 - h, f0));
						const over = sub(place(k, s0, f0 + h), place(k, s0, f0 - h));
						const look = unit(scale(cross(along, over), -side));
						const at = place(k, s, f);
						// (Along a rib two panels meet: there both go off it by the same way.)
						const turn = Math.atan2(at[2], at[0]);
						const round: V = [-Math.sin(turn), 0, Math.cos(turn)];
						const off =
							i && i < ACROSS
								? look
								: unit(add(look, round, -dot(look, round)));
						row.push(corner(out, add(at, off, CLOTH / 2), look));
						if (i && last.length)
							four(out, last[i - 1]!, last[i]!, row[i]!, row[i - 1]!);
					}
					last = row;
				}
			}
		};
		const cuts: readonly (readonly [number, number, Solid])[] =
			pattern === "edge"
				? [
						[0, 0.9, one],
						[0.9, 1, other],
					]
				: pattern === "ring"
					? [
							[0, 0.4, one],
							[0.4, 0.7, other],
							[0.7, 1, one],
						]
					: [[0, 1, one]];
		for (let k = 0; k < ribs; k++)
			if (pattern === "panels") panel(k % 2 ? other : one, k, 0, 1);
			else for (const [a, b, out] of cuts) panel(out, k, a, b);

		// The runner goes up the stick as it opens, for the stays are as long as they are.
		const inner = r + 0.004;
		const stay = (u: number, trace: typeof now) => {
			const [out, down] = trace(STAY);
			return [NECK + out * rib, peak - down * rib - 0.004 - 0.004 * u] as const;
		};
		const [farOpen] = stay(1, whole);
		const reach = Math.hypot(farOpen - inner, rib * (paper ? 0.2 : 0.16));
		const [far, high] = stay(open, now);
		const runner = Math.max(
			clear - 0.02,
			high - Math.sqrt(Math.max(0, reach ** 2 - (far - inner) ** 2)),
		);
		spun(
			paper ? bones : metal,
			rounds([
				[0, runner - 0.03],
				[r + 0.0035, runner - 0.03, 0.001],
				[r + 0.0035, runner - 0.008],
				[r + 0.0075, runner - 0.005, 0.001],
				[r + 0.0075, runner + 0.005, 0.001],
				[0, runner + 0.005],
			]),
			14,
		);
		const [thick, sides] = paper ? [0.0052, 4] : [0.0032, 5];
		// (What lies side by side in a shut one has less room.)
		const slim = Math.min(thick, ((TAU * (NECK + 0.012)) / ribs) * 0.8);
		for (let k = 0; k < ribs; k++) {
			const turn = (TAU * k) / ribs;
			const on = (out: number, up: number): V => [
				Math.cos(turn) * out,
				up,
				Math.sin(turn) * out,
			];
			const under = (s: number) => {
				const [out, down] = now(s);
				const a = way(s, open);
				const off = CLOTH / 2 + slim / 2;
				return on(
					Math.max(0.004, NECK + out * rib - Math.cos(a) * off),
					peak - down * rib - Math.sin(a) * off,
				);
			};
			swept(bones, line([0.02, 0.25, 0.5, 0.75, 1].map(under)), [slim, slim], {
				up: [-Math.sin(turn), 0, Math.cos(turn)],
				rows: 8,
				sides,
			});
			post(bones, on(inner, runner), under(STAY), [slim * 0.85, slim * 0.85], {
				sides,
				bevel: 0,
			});
		}

		const parts: Part[] = [
			{ name: "stick", stuff: of, shape: meshOf(stick) },
			{ name: "handle", stuff: grip, shape: meshOf(held) },
			{
				name: "ribs",
				stuff: paper ? "bamboo" : "steel",
				shape: meshOf(bones),
			},
			{ name: "cloth", stuff, shape: meshOf(one) },
		];
		if (metal.index.length)
			parts.push({ name: "fittings", stuff: "steel", shape: meshOf(metal) });
		if (other.index.length)
			parts.push({ name: "trim", stuff: trim, shape: meshOf(other) });
		return {
			parts,
			grips: {
				one: {
					palm: [hold, foot + HAND * 0.52, 0],
					into: [-1, 0, 0],
					about: hold * 2,
				},
			},
		};
	},
});
