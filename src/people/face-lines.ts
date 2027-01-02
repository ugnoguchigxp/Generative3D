/**
 * The lines a face is drawn with: nose, wrinkles and brows. Each point of a line belongs to one feature
 * and is counted in that feature's own size, so a line goes along with what it belongs to, and one from the
 * nose to the mouth stays between the two wherever they are. ./paint.ts lays them on the skin as seen from
 * before the face.
 */
import { Vector4 } from "three";
import type { Person } from "./asked";
import { brows, kindName } from "./choices";
import type { Sizes } from "./face-rules";
import { childish, faceYears, middleAge } from "./growth";

/** Where a face is drawn: its middle between the eyes, half its width there, and the sizes in that. */
export interface Drawing {
	half: number;
	sizes: Sizes;
	middle: [number, number];
}
type Frame = "eye" | "brow" | "nose" | "mouth" | "chin";
type Spot = [frame: Frame, x: number, y: number];
interface Line {
	/** Where it begins, what it passes in the middle, where it ends. */
	way: [Spot, Spot, Spot];
	/** Half its thickness there, in hundredths of the face's half width. */
	half: [number, number, number];
	/** 0 is a fold of the skin, 1 is ink. */
	tone: number;
	/** On one side alone: the one away from the lamp. */
	one?: true;
}
/** How many lines a face has. All are there in every one, some too thin to see, so that two can be mixed. */
export const lineCount = 13;
/** So many of them, the last, are beside the mouth and round the eyes and brows. */
export const linesBeside = 8;

const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** Where a spot lies, in half widths of the face from between the eyes. */
const placed = (s: Sizes, [frame, x, y]: Spot): [number, number] => {
	switch (frame) {
		case "eye":
			return [s.eyeAt + (x * s.eyeWide) / 2, (y * s.eyeTall) / 2];
		case "brow":
			return [s.browIn + x * (s.browOut - s.browIn), s.browUp + y / 10];
		case "nose":
			return [x * s.noseHalf, -s.noseAt + y / 10];
		case "mouth":
			return [x * s.mouthHalf, -s.mouthAt + y / 10];
		case "chin":
			return [x / 10, -s.chinAt + y / 10];
	}
};
const line = (
	way: Line["way"],
	half: Line["half"],
	tone: number,
	much = 1,
	one?: true,
): Line => ({
	way,
	half: half.map((n) => n * much) as Line["half"],
	tone,
	...(one ? { one } : {}),
});

/** The parts a nose is put together of; each kind takes some of them, so much of each. */
interface NoseParts {
	/** The two holes. */
	holes?: number;
	/** The curves of the wings. */
	wings?: number;
	/** The bow under the tip, and how far it hangs. */
	tip?: number;
	hangs?: number;
	/** The line down one side of the bridge: how strong, how far up, how far it stands out half way. */
	side?: number;
	up?: number;
	out?: number;
	/** The ball of the tip. */
	ball?: number;
}
const noses: Record<string, NoseParts> = {
	straight: { holes: 0.5, side: 1, up: 3.6, out: 0.42 },
	low: { holes: 1.2, tip: 0.5, hangs: -0.1 },
	hooked: { wings: 0.7, side: 1.1, up: 3.2, out: 0.95, tip: 1, hangs: 0.45 },
	upturned: { holes: 1.35, tip: 0.6, hangs: -0.35, wings: 0.35 },
	round: { ball: 1, wings: 0.8, holes: 0.5 },
	narrow: { side: 0.9, up: 3, out: 0.35, tip: 0.6, hangs: 0.1 },
	broad: { wings: 1.1, holes: 0.9, tip: 0.6, hangs: 0.05 },
	long: { side: 1, up: 3.9, out: 0.5, tip: 0.9, hangs: 0.5, wings: 0.4 },
	button: { holes: 0.7, tip: 0.8, hangs: 0 },
	big: { side: 0.9, up: 2.6, out: 0.7, wings: 1.1, tip: 1, hangs: 0.3 },
	flared: { wings: 1.3, holes: 1.2 },
};
function nose(p: Person): Line[] {
	const man = Math.max(0, p.sex);
	const old = clamp((p.age - 42) / 28);
	const kind = noses[p.kinds.nose];
	// Little of a nose is drawn on the young and on women: its two holes, no more.
	const {
		holes = 0,
		wings = 0,
		tip = 0,
		hangs = 0,
		side = 0,
		up = 2,
		out = 0.5,
		ball = 0,
	} = kind ?? {
		holes: 1 - 0.4 * old,
		wings: 0.16 * man + 0.7 * old,
		tip: 0.2 * man + 0.55 * old,
		hangs: 0.1,
		side: 0.6 * man * (1 - 0.3 * old),
		up: 1.6,
		out: 0.55,
	};
	/** A child's nose has no ridge to draw, and small wings. */
	const flat = 1 - childish(p.age);
	return [
		line(
			[
				["nose", 0.28, 0.02],
				["nose", 0.5, 0.17],
				["nose", 0.76, 0],
			],
			[0.5, 1.7, 0.5],
			0.8,
			holes * 0.8,
		),
		line(
			[
				["nose", 0.88, 1.05],
				["nose", 1.12, 0.45],
				["nose", 0.8, -0.05],
			],
			[0.3, 1.15, 0.7],
			0.6,
			wings * flat,
		),
		line(
			[
				["nose", -0.42, -0.05],
				["nose", 0, -0.12 - hangs],
				["nose", 0.42, -0.05],
			],
			[0.3, 1.1, 0.3],
			0.6,
			tip * flat,
			true,
		),
		line(
			[
				["nose", 0.25, up],
				["nose", out, up * 0.42],
				["nose", 0.62, 0.35],
			],
			[0.3, 1, 0.8],
			0.6,
			side * flat,
			true,
		),
		line(
			[
				["nose", 0.3, 1.5],
				["nose", 0.78, 0.95],
				["nose", 0.5, 0.1],
			],
			[0.3, 1, 0.4],
			0.6,
			ball * flat,
			true,
		),
	];
}

/** What sets one kind of mouth apart, in tenths of the face's half width. */
interface MouthKind {
	/** How far the line dips in its middle, as an upper lip with two peaks shapes it. */
	bow?: number;
	/** How high its ends are. */
	rise?: number;
	/** How high the upper and the lower lip are, and how plain their colour is. */
	upper?: number;
	lower?: number;
	colour?: number;
}
const mouths: Record<string, MouthKind> = {
	own: {},
	thin: { upper: 0.25, lower: 0.45, colour: -0.3 },
	full: { upper: 0.85, lower: 1.15, colour: 0.45, bow: 0.1 },
	small: { upper: 0.7, lower: 0.94, colour: 0.42, bow: 0.04 },
	wide: {},
	smiling: { rise: 0.34 },
	stern: { rise: -0.4 },
	pouting: { lower: 1.25, colour: 0.35 },
	soft: { upper: 0.73, lower: 0.98, colour: 0.34, bow: 0.02 },
	forward: { bow: 0.08, upper: 0.7, lower: 0.95, colour: 0.2 },
};
/** The mouth in numbers for the painter: half its width, how high its ends are, how far it is open; its lips. */
export function mouthOf(p: Person, { half, sizes }: Drawing) {
	const { smile = 0, laugh = 0, pout = 0, browsDown = 0 } = p.mood;
	/** Of a mouth that speaks: how far it is open for an “ah”, and how far drawn together for an “oh”. */
	const { ah = 0, oh = 0 } = p.mood;
	const kind = mouths[kindName("mouth", p.kinds.mouth)] ?? {};
	const asked = (name: string) => (p.face as Record<string, number>)[name] ?? 0;
	const unit = half * 1000;
	// The resting width is part of the skull fit. A smile travels across
	// the cheek without pushing the pupils or the nose out of the way.
	const room = Math.max(
		0,
		Math.min(0.64, 0.72 * sizes.jawHalf) - sizes.mouthHalf,
	);
	const travel = 0.24 * p.look.smileWidth * Math.max(smile, laugh);
	const wide = (sizes.mouthHalf + Math.min(room, travel)) * unit;
	const open = laugh > 0.3 ? laugh : 0;
	/** Who laughs has them up already. */
	const rise =
		(0.22 +
			0.75 * smile +
			0.25 * laugh -
			0.3 * pout -
			0.22 * browsDown +
			((kind.rise ?? 0) + (p.portrait ? 0.35 : 0.14) * asked("mouthCorner")) *
				(1 - Math.min(1, laugh * 1.6))) *
		0.1;
	// A narrow lip needs a finer seam. Keep a little colour visible on
	// either side, even when the upper lip is thinner than the ink.
	const upper = (kind.upper ?? 0.5) + 0.2 * asked("lipUpperFull");
	const lower = (kind.lower ?? 0.75) + 0.2 * asked("lipLowerFull");
	const portrait = p.portrait && p.sex < 0;
	const thin = portrait ? clamp((0.42 - Math.min(upper, lower)) / 0.24) : 0;
	const lips = {
		at: -sizes.mouthAt * unit,
		upper: (portrait ? Math.max(upper, 0.27) : upper) * 0.1 * unit,
		lower: (portrait ? Math.max(lower, 0.35) : lower) * 0.1 * unit,
		thin,
		colour: kind.colour ?? 0,
	};
	if (ah || oh)
		return {
			...lips,
			wide: sizes.mouthHalf * unit * (1 - 0.2 * ah - 0.44 * oh),
			rest: wide,
			// (Its corners stay where they are: raised, every word would be said with a smile.)
			rise: 0.02 * ah * unit,
			gape:
				(p.portrait ? 0.137 * ah + 0.067 * oh : 0.13 * ah + 0.055 * oh) * unit,
			bow: 0,
			speaks: 1,
		};
	return {
		...lips,
		wide,
		/** Half its width while it says nothing: what is drawn beside it on the cheeks stays there. */
		rest: wide,
		rise: rise * unit * (1 - 0.32 * p.look.relief * Math.min(1, 2 * open)),
		// More of the teeth can show without driving the lids into a full laugh.
		gape: open * (0.19 + 0.075 * p.look.relief * (1 - open)) * unit,
		// Follow the upper lip in a drawn portrait too. Keep the centre
		// shallow even on strongly sculpted lips and flatten it on speech.
		bow: open
			? 0
			: half *
				Math.min(
					9.5,
					100 * (kind.bow ?? 0.03) * (1 + 0.5 * Math.tanh(2 * asked("lipBow"))),
				),
		speaks: 0,
	};
}
/** What years, and laughing, draw into a face. */
function folds(p: Person): Line[] {
	const woman = Math.max(0, -p.sex);
	const from = (years: number, over: number) => clamp((p.age - years) / over);
	const { smile = 0, laugh = 0 } = p.mood;
	const { lids, jaw, crease } = faceYears(p);
	const glad = Math.max(smile * 0.55, laugh) * from(34, 20);
	const soft = 1 - 0.35 * woman;
	const relief = p.look.relief;
	const lift = relief * glad;
	return [
		// From the wing of the nose round the corner of the mouth.
		line(
			[
				["nose", 1.42 - 0.43 * relief, 0.55],
				["mouth", 1.14 + 0.12 * lift, 1.35 + 0.75 * lift],
				["mouth", 1.38 - 0.26 * relief, -0.1 - 0.98 * relief],
			],
			[0.5, 1.25, 0.3],
			0.4,
			Math.min(
				1.15,
				Math.max(
					soft * (clamp((crease - 34) / 30) + 0.2 * middleAge(crease)) +
						glad * 0.8,
					p.look.nasolabial,
				),
			),
		),
		// Bags under the eyes.
		line(
			[
				["eye", -0.62, -1.5],
				["eye", 0.15, -2.05],
				["eye", 0.95, -1.45],
			],
			[0.3, 0.95, 0.3],
			0.3,
			Math.max(
				soft * (clamp((lids - 36) / 30) + 0.23 * middleAge(lids)),
				p.look.eyeBags,
			),
		),
		line(
			[
				["eye", 1.42, 0.35],
				["eye", 1.62, 0.6],
				["eye", 1.8, 1.05],
			],
			[0.8, 0.7, 0.2],
			0.3,
			soft * from(40, 28) + 0.6 * glad * from(36, 14),
		),
		line(
			[
				["eye", 1.42, -0.25],
				["eye", 1.62, -0.45],
				["eye", 1.8, -0.85],
			],
			[0.8, 0.7, 0.2],
			0.3,
			soft * from(54, 18) + 0.6 * glad * from(40, 14),
		),
		// Over the brows.
		line(
			[
				["brow", 0.02, 1.35],
				["brow", 0.42, 1.75],
				["brow", 0.95, 1.2],
			],
			[0.2, 0.9, 0.2],
			0.3,
			Math.max(soft * from(54, 18), p.look.foreheadLines),
		),
		line(
			[
				["brow", 0.12, 2.15],
				["brow", 0.42, 2.45],
				["brow", 0.8, 2.05],
			],
			[0.2, 0.75, 0.2],
			0.3,
			Math.max(soft * from(62, 16), p.look.foreheadLines * 0.85),
		),
		// Between them.
		line(
			[
				["brow", -0.16, 0.35],
				["brow", -0.13, 0],
				["brow", -0.17, -0.45],
			],
			[0.2, 0.7, 0.3],
			0.3,
			Math.max((1 - woman) * from(50, 20), p.look.browFurrow),
		),
		// What hangs beside the chin.
		line(
			[
				["mouth", 1.2, -1.35],
				["mouth", 1.32, -2.1],
				["mouth", 1.12, -2.9],
			],
			[0.2, 0.85, 0.2],
			0.3,
			from(60, 16) + 0.23 * soft * middleAge(jaw),
		),
	];
}

const lay = (
	out: Vector4[],
	lines: Line[],
	{ half, sizes }: Drawing,
	first = 0,
) => {
	const unit = half * 1000;
	for (const [i, { way, half: thick, tone, one }] of lines.entries()) {
		const n = first + i;
		const [a, b, c] = way.map((it) =>
			placed(sizes, it).map((k) => k * unit),
		) as [[number, number], [number, number], [number, number]];
		// The middle one is passed: the point that pulls the curve there lies as far again beyond it.
		const pull = [0, 1].map((k) => 2 * b[k]! - (a[k]! + c[k]!) / 2);
		const [from, middle, to] = thick.map((k) => (k * unit) / 100);
		out[n * 3]!.set(a[0], a[1], pull[0]!, pull[1]!);
		out[n * 3 + 1]!.set(c[0], c[1], tone, one ? 1 : 0);
		out[n * 3 + 2]!.set(from!, middle!, to!, 0);
	}
};
/** Three rows of four numbers to a line: where it begins and is pulled; where it ends, its tone, its side; its halves. */
export function inked(out: Vector4[], p: Person, drawing: Drawing) {
	const lines = nose(p);
	const beside = folds(p);
	if (beside.length !== linesBeside || lines.length + linesBeside !== lineCount)
		throw new Error(`${lines.length + beside.length} lines`);
	const { rest } = mouthOf(p, drawing);
	const at = (width: number): Drawing =>
		p.look.smileWidth
			? {
					...drawing,
					sizes: { ...drawing.sizes, mouthHalf: width / (drawing.half * 1000) },
				}
			: drawing;
	// A vowel has no effect on the nose or the folds beside the mouth.
	lay(out, lines, drawing);
	lay(out, beside, at(rest), lines.length);
}

/** How the thickness of a brow goes, from the nose outward, its thickest being 1: full at first, then to a point. */
const bristle = [0.72, 0.95, 1, 1, 0.92, 0.76, 0.54, 0.29, 0.05];
/** Nine points of a brow from the nose outward: where, and half its height there. */
export function browed(
	out: Vector4[],
	p: Person,
	{ half, sizes: s }: Drawing,
): void {
	const kind = brows.find(({ name }) => name === p.look.brow);
	if (!kind) throw new Error(`no ${p.look.brow}`);
	const [[x0, y0], [x1, y1], [x2, y2]] = kind.line;
	const { browsUp = 0, browsDown = 0 } = p.mood;
	const unit = half * 1000;
	const most = Math.max(...kind.thick);
	// What is left of its kind when brow and eye have agreed on how much room there is.
	const bold = Math.min(1.6, Math.max(0.52, (most / 4.4) ** 0.95));
	const turn = Math.tan((p.look.browTilt * Math.PI) / 180);
	const wide = s.browOut - s.browIn;
	/** Up to 1: it ends round, as a dot does, and in no point. */
	const round = Math.min(1, Math.max(0, (kind.thick[3] / most - 0.35) / 0.2));
	const peak = (x1 - x0) / (x2 - x0);
	const man = Math.max(0, p.sex);
	for (let i = 0; i < 9; i++) {
		const t = i / 8;
		// How far the ends lie under its highest place; drawn ones are bent more plainly.
		const below =
			t < peak
				? // Low toward the nose it would frown.
					(0.8 * (y1 - y0) * ((peak - t) / peak) ** 1.7) / 80
				: 1.7 *
					((y1 - y2) / 80 + 0.022 * (1 - round)) *
					((t - peak) / (1 - peak)) ** 1.8;
		const own = through4(kind.thick, t) / most;
		out[i]!.set(
			(s.browIn + t * wide) * unit,
			(s.browUp +
				0.055 * (1 - 0.2 * man) -
				below +
				0.075 * p.look.browArch * (4 * t * (1 - t) - 0.5) +
				(t - 0.5) * wide * turn +
				0.075 * browsUp -
				browsDown * (0.075 - 0.06 * t)) *
				unit,
			(s.browThick / 2) *
				unit *
				bold *
				(bristle[i]! + (0.8 - bristle[i]!) * round) *
				own,
			0,
		);
	}
}
/** Four numbers at the start, the middle, the peak and the end. */
const through4 = ([a, b, c, d]: readonly number[], t: number) =>
	t < 0.35
		? a! + ((b! - a!) * t) / 0.35
		: t < 0.68
			? b! + ((c! - b!) * (t - 0.35)) / 0.33
			: c! + ((d! - c!) * (t - 0.68)) / 0.32;

/** How far a nose's shade goes up its flank and under its tip, and how broad it is; 0 to 1 each. */
export function noseLight({ sex, age, kinds: { nose: kind } }: Person) {
	const man = Math.max(0, sex);
	const old = clamp((age - 42) / 28);
	const of = noses[kind];
	return [
		of ? 0.9 * (of.side ?? 0) + 0.25 * man : 0.1 + 0.22 * man,
		0.35 + 0.3 * (of ? (of.tip ?? 0) : 0.4 * old) + 0.2 * man,
	].map(clamp) as [number, number];
}
