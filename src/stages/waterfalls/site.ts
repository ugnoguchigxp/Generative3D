/** Where one stands before a waterfall, of whatever size it is asked for, and from where it is seen: numbers alone. */
import { clamp, smooth } from "../../algorithms/vector";
import {
	fitted,
	HOLLOW,
	type Place,
	sizeOf,
	waterfallKinds,
	type WaterfallForm,
	type WaterfallName,
} from "../../algorithms/waterfall";
import type { Shot } from "../../play/registered";
import { CLEAR, type Lie } from "./valley";

/** How many times as wide and as high, and with how many times as much water, as is usual for it. */
export type Asked = {
	falls: WaterfallName;
	width: number;
	height: number;
	flow: number;
};

/** In the valley before it: so much of its height over its pool, and as near as `near` times what is usual. */
type Stand = { up: number; near?: number; valley: Lie };
/** On the edge of the cliff beside it, by places of the fall's own: where one stands, and what lies along -z. */
type Beside = { at: Place; to: Place };
/** A gorge in the woods, as there is one before most falls of Japan. */
const gorge: Lie = {
	pool: 0.2,
	steep: [0.95, 1.05],
	over: 0.8,
	opens: 0.9,
	runs: 0.03,
	brush: 0.9,
	trees: 0.6,
	stones: 1,
	grass: 0.2,
};
const stands: Record<WaterfallName, Stand | Beside> = {
	horseshoe: { at: [255.3, 296], to: [30, 30] },
	american: {
		up: 0.1,
		valley: { ...gorge, pool: 1.1, steep: [0.7, 0.7], runs: 0.004 },
	},
	ribbon: { up: 0.026, valley: { ...gorge, steep: [0.8, 0.9], grass: 0.5 } },
	steps: { up: 0.1, near: 1.3, valley: { ...gorge, pool: 0.7, grass: 0.35 } },
	garden: {
		up: 0.18,
		valley: {
			...gorge,
			pool: 1.7,
			steep: [0.35, 0.35],
			over: 1.6,
			runs: 0.01,
		},
	},
	kegon: {
		up: 0.026,
		valley: { ...gorge, pool: 0.17, steep: [1.15, 1.25], opens: 0.45 },
	},
	nachi: {
		up: 0.02,
		near: 0.95,
		valley: {
			...gorge,
			pool: 0.11,
			steep: [1.1, 1.2],
			stones: 1.3,
			trees: 0.9,
		},
	},
	fukuroda: {
		up: 0.03,
		near: 0.9,
		valley: {
			...gorge,
			pool: 0.12,
			steep: [1.1, 1.3],
			over: 0.9,
			clings: 0.06,
		},
	},
	shiraito: {
		up: 0.035,
		near: 0.4,
		valley: {
			...gorge,
			pool: 1.5,
			stones: 1.8,
			steep: [0.7, 0.8],
			runs: 0.02,
			grass: 0.62,
		},
	},
	nabegataki: {
		up: 0.055,
		valley: {
			...gorge,
			pool: 1.05,
			steep: [0.8, 0.9],
			over: 0.95,
			runs: 0.012,
			trees: 0.8,
			grass: 0.3,
		},
	},
	shomyo: {
		up: 0.012,
		near: 0.85,
		valley: {
			...gorge,
			pool: 0.09,
			steep: [1.1, 1],
			runs: 0.035,
			stones: 1.6,
			trees: 0.8,
		},
	},
	harajiri: {
		up: 0.045,
		near: 0.85,
		valley: {
			...gorge,
			pool: 2,
			steep: [0.5, 0.45],
			over: 0.55,
			runs: 0.008,
			trees: 0.35,
			grass: 0.62,
		},
	},
	ryuzu: {
		up: 0.05,
		near: 1.1,
		valley: { ...gorge, pool: 0.4, steep: [0.6, 0.7], over: 0.9, trees: 0.9 },
	},
};

/** All of it that hangs on how large it is. Its form is in the places of the stage: those who act stand about the origin. */
export type Layout = {
	form: WaterfallForm;
	/** Metres from them to the middle of its lip, along -z, and how far its foot comes out from there. */
	far: number;
	reach: number;
	/** How wide it is from there, with its springs. */
	broad: number;
	/** Where it ends to all sides: what a picture of all of it has to show. */
	ends: (readonly [x: number, y: number, z: number])[];
	/** The valley that they stand in, how high over the pool of it, and how far that goes from the foot; those who stand on the cliff have none. */
	valley?: { lie: Lie; up: number; basin: number };
};

export function layoutOf({ falls, width, height, flow }: Asked): Layout {
	const kind: WaterfallForm = waterfallKinds[falls];
	const usual = sizeOf(kind);
	const form = fitted(kind, {
		wide: usual.wide * width,
		high: usual.high * height,
		flow: usual.flow * flow,
	});
	const stand = stands[falls];
	const [first, last] = [form.lip[0]!, form.lip.at(-1)!];
	const reach =
		form.ledges.reduce(
			(sum, [drop, out, slide = form.lean]) => sum + out + drop * slide,
			0,
		) +
		form.talus * 1.35;
	const [left, right] = form.springs?.over ?? [0, 0];
	const chord = Math.hypot(last[0] - first[0], last[1] - first[1]);
	const broad = chord + left + right + form.fan * form.high;
	/** The place `over` metres along a bank from the lip. */
	const along = (end: Place, bank: readonly Place[], over: number): Place => {
		let [from, left] = [end, over];
		for (const next of bank) {
			const long = Math.hypot(next[0] - from[0], next[1] - from[1]);
			if (left <= long) {
				const t = left / (long || 1);
				return [
					from[0] + (next[0] - from[0]) * t,
					from[1] + (next[1] - from[1]) * t,
				];
			}
			[from, left] = [next, left - long];
		}
		return from;
	};
	const spreads = 0.5 * form.fan * form.high;
	const seen = (
		[
			[first, form.banks[0], left],
			[last, form.banks[1], right],
		] as const
	).flatMap(([end, bank, over]) => [
		[end[0], form.high, end[1]] as const,
		...[over, spreads].map((far) => {
			const [x, z] = along(end, bank, far);
			return [x, 0, z] as const;
		}),
	]);
	let [at, to, valley]: [Place, Place, Layout["valley"]] = [
		[0, 0],
		[0, 0],
		undefined,
	];
	if ("at" in stand) {
		// (That end of the lip goes along with how wide it is, and the bank with that.)
		const end = kind.lip.at(-1)!;
		at = [stand.at[0] + last[0] - end[0], stand.at[1] + last[1] - end[1]];
		to = [stand.to[0] * width, stand.to[1] * width];
	} else {
		const { near = 1 } = stand;
		to = [
			form.lip.reduce((sum, [x]) => sum + x, 0) / form.lip.length,
			form.lip.reduce((sum, [, z]) => sum + z, 0) / form.lip.length,
		];
		// (A little aside of the way that it falls.)
		const [nx, nz] = [
			(first[1] - last[1]) / chord,
			(last[0] - first[0]) / chord,
		];
		// Where it comes round to both sides one stands so far off that it is not wider than a picture.
		const sides = seen.map(([x, , z]) => {
			const [px, pz] = [x - to[0], z - to[1]];
			return px * nx + pz * nz + 0.85 * Math.abs(px * nz - pz * nx);
		});
		const round = Math.max(...sides);
		const basin = Math.max(2.5, stand.valley.pool * form.high);
		const far = Math.max(
			reach + 9 + near * Math.max(1.05 * form.high, 0.75 * broad),
			reach + basin + CLEAR,
			round + Math.min(26, round * 0.29),
		);
		at = [to[0] + (nx + 0.07 * nz) * far, to[1] + (nz - 0.07 * nx) * far];
		valley = {
			lie: stand.valley,
			up: Math.max(0.35, stand.up * form.high),
			basin,
		};
	}
	const [dx, dz] = [to[0] - at[0], to[1] - at[1]];
	const far = Math.hypot(dx, dz);
	const [c, s] = [-dz / far, dx / far];
	const here = ([x, z]: Place): Place => {
		const [px, pz] = [x - at[0], z - at[1]];
		return [px * c + pz * s, pz * c - px * s];
	};
	/** Seen from the air a cliff must not end: it goes on the way that it went, as far as that sees. */
	const onward = (bank: readonly Place[]): Place[] => {
		const [a, b] = [bank.at(-2)!, bank.at(-1)!];
		const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
		const out = bank.map(here);
		// (By steps that are not much longer than the last, or the round line through them would make a loop.)
		let [step, gone] = [long, 0];
		while (gone < 1.2 * form.high + 0.6 * broad) {
			step *= 1.5;
			gone += step;
			const on = (n: 0 | 1) => b[n] + ((b[n] - a[n]) / long) * gone;
			out.push(here([on(0), on(1)]));
		}
		return out;
	};
	return {
		form: {
			...form,
			lip: form.lip.map(here),
			banks: !valley
				? [form.banks[0].map(here), form.banks[1].map(here)]
				: [onward(form.banks[0]), onward(form.banks[1])],
			// (It ends where its stream leaves it.)
			pool: valley ? valley.basin * 1.12 : form.pool,
		},
		far,
		reach,
		broad,
		ends: seen.map(([x, y, z]) => {
			const [px, pz] = here([x, z]);
			return [px, y, pz] as const;
		}),
		...(valley && { valley }),
	};
}

const WIDE = 16 / 9;
const degrees = (angle: number) => (angle * 180) / Math.PI;
export type Views = Record<
	"all-the-fall" | "foot-of-the-fall" | "over-the-fall",
	Shot
> & { "behind-the-fall"?: Shot };

/** The great horseshoe from the cliff beside it, when it is as large as it was: from there it is no matter of one middle and two sides. */
const beside = {
	"all-the-fall": {
		means: "All of it, over the edge",
		eye: [-3, 4, -7],
		to: [-16, -30, -300],
		fov: 46,
	},
	"foot-of-the-fall": {
		means:
			"Up at it from the water at its foot, with its two sides round the picture",
		eye: [-150, -48, -170],
		to: [-150, -28, -360],
		fov: 52,
	},
	"over-the-fall": {
		means: "From the air, with the river above it",
		eye: [-60, 70, 60],
		to: [-90, -40, -330],
		fov: 44,
	},
} as const;

/** Pictures of the fall itself, without anybody. */
export function viewsOf(asked: Asked, layout: Layout): Views {
	const { far, reach, broad, ends, valley, form } = layout;
	const shot = (
		means: string,
		eye: Shot["eye"],
		to: Shot["to"],
		fov: number,
	): Shot => ({ means, eye, to, fov, alone: true });
	if (!valley) {
		// (What is near stays where it is, and what is far goes with how large the fall is.)
		const sized = ([x, y, z]: readonly [number, number, number]) => {
			const t = smooth(10, 100, Math.hypot(x, z));
			const wide = 1 + (asked.width - 1) * t;
			return [x * wide, y * (1 + (asked.height - 1) * t), z * wide] as const;
		};
		return Object.fromEntries(
			Object.entries(beside).map(([name, { means, eye, to, fov }]) => [
				name,
				shot(means, sized(eye), sized(to), fov),
			]),
		) as Views;
	}
	const { high } = form;
	const { up, basin } = valley;
	// (From over the stream, a little higher than a head: from a rock, or a bridge.)
	const EYE = clamp(
		Math.max(high * 0.1 - up, far * 0.05),
		Math.min(1.5 + high * 0.07, 2.8),
		30,
	);
	const on = Math.max(0, Math.min(far - reach - basin - 6, 7));
	const from = [-1.5, EYE, -on] as const;
	const seen = [
		...ends.map(([x, y, z]) => [x, y - up, z] as const),
		[0, high * 1.05 - up, -far] as const,
		[0, -up, reach - far] as const,
	].map(([x, y, z]) => [x - from[0], y - from[1], from[2] - z] as const);
	// (With springs on one bank the middle of it all is not where the lip is.)
	const turns = seen.map(([x, , off]) => Math.atan2(x, off));
	const turn = (Math.max(...turns) + Math.min(...turns)) / 2;
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	/** Metres to the right, up, and on, for who looks that way. */
	const points = seen.map(
		([x, y, off]) => [x * c - off * s, y, x * s + off * c] as const,
	);
	const slopes = points.map(([, y, off]) => Math.atan2(y, off));
	const tilt = (Math.max(...slopes) + Math.min(...slopes)) / 2;
	/** Half of what the picture has to show from its middle up, metres for each metre away. */
	const half = Math.max(
		...points.map(([x, y, off]) => {
			const away = Math.max(1, off * Math.cos(tilt) + y * Math.sin(tilt));
			const up = off * -Math.sin(tilt) + y * Math.cos(tilt);
			return Math.max(Math.abs(up), Math.abs(x) / WIDE) / away;
		}),
	);
	const fov = clamp(degrees(2 * Math.atan(half * 1.06)), 24, 75);
	const near = far * 0.48;
	const much = Math.max(high, broad * 0.8);
	const { under } = form.rock;
	return {
		"all-the-fall": shot(
			"All of it, across its pool",
			from,
			[
				from[0] + (far - on) * s,
				EYE + (far - on) * Math.tan(tilt),
				from[2] - (far - on) * c,
			],
			fov,
		),
		"foot-of-the-fall": shot(
			"Its foot, where it comes down",
			[far * 0.05, Math.max(1.6, far * 0.045) - up, reach + near - far],
			[-far * 0.02, near * 0.22 - up, reach * 0.4 - far],
			44,
		),
		"over-the-fall": shot(
			"From the air, with the river above it",
			[much * 0.45, high * 1.05 + much * 0.42 - up, reach + much * 0.8 - far],
			[0, high * 0.55 - up, -far],
			46,
		),
		...(!form.ledges.length &&
			under > high * HOLLOW && {
				"behind-the-fall": shot(
					"Out through the curtain, from the hollow behind it",
					[broad * 0.16, high * 0.22 - up, -far - under * 0.72],
					[-broad * 0.12, high * 0.62 - up, 14 - far],
					58,
				),
			}),
	};
}
