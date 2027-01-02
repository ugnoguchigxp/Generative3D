/**
 * What may be asked of a car, and the few places that all of its parts keep to: its frame. A part asks the frame and never
 * another part, so any nose goes with any cabin and any tail. Metres; +z the front, +x its left side, the ground at y = 0.
 */
import { understood, type Asked } from "../values";
import { clamp, mix, smooth } from "../vector";

const n = (means: string, usual: number, least: number, most: number) => ({
	means,
	usual,
	least,
	most,
});
const w = <const T extends readonly string[]>(
	means: string,
	usual: T[number],
	of: T,
) => ({ means, usual, of });

/** The colours that one can have; what they look like is for whoever draws them. */
export const paints = [
	"white",
	"silver",
	"graphite",
	"black",
	"navy",
	"moss",
	"wine",
	"sand",
	"sky",
	"yellow",
	"cream",
] as const;
export type Paint = (typeof paints)[number];

export const values = {
	// Proportions
	long: n("how long all of it is", 4.7, 3.2, 12),
	wide: n("how wide its body is, without the mirrors", 1.82, 1.45, 2.5),
	high: n("how high its roof is", 1.45, 1.05, 3.1),
	between: n("from the front axle to the rear one", 2.78, 1.9, 6),
	front: n("from the front axle to the nose", 0.9, 0.55, 1.45),
	tyre: n("how high a wheel is, with its tyre", 0.66, 0.5, 1.05),
	clear: n("how far its sills are off the ground", 0.17, 0.09, 0.6),
	// Lines
	belt: n(
		"how high the lower edge of its windows is, as a share of its height",
		0.645,
		0.4,
		0.75,
	),
	hood: n(
		"how high its nose is, as a share of the way from the sills to the windows",
		0.7,
		0.4,
		1,
	),
	deck: n("how high its tail is, as a share of the same", 1.02, 0.7, 1.15),
	cowl: n(
		"how far behind the front axle its windscreen stands; less than 0: before it",
		0.42,
		-1.2,
		1,
	),
	rake: n("how far its windscreen leans back, in degrees", 60, 4, 68),
	boot: n("how far its rear window ends before the tail", 0.5, 0, 1.1),
	back: n("how far its rear window leans forward, in degrees", 60, 0, 76),
	// Character
	round: n(
		"how round its corners are: 0 like a box, 1 like a pebble",
		0.55,
		0,
		1,
	),
	lean: n("how far its nose draws back towards the bonnet", 0.5, 0, 1),
	tuck: n("how far its side windows lean inwards", 0.16, 0.01, 0.3),
	crest: n(
		"how high its front wings stand over the bonnet between them",
		0,
		0,
		0.12,
	),
	hips: n(
		"how much further than in front its body stands out over the rear wheels",
		0,
		0,
		0.08,
	),
	flare: n("how far its body stands out over the wheels", 0.018, 0, 0.09),
	fold: n("how sharp the fold along its side is", 0.5, 0, 1),
	eye: n("how wide its headlamps are: 0 short, 1 long", 0.5, 0, 1),
	brow: n(
		"how high its headlamps sit: 0 low, 1 close under the bonnet",
		0.6,
		0,
		1,
	),
	mouth: n(
		"how high the opening in its bumper is, as a share of the bumper",
		0.4,
		0.15,
		0.7,
	),
	wedge: n(
		"how far the line under its windows rises towards the tail",
		0.03,
		-0.02,
		0.12,
	),
	// Parts
	doors: w("how many doors its sides have, both together", "4", ["2", "4"]),
	load: w(
		"what is behind its cabin: nothing of its own, an open bed, a box, a flat floor with sides, a tank, or a bed that tips",
		"none",
		["none", "bed", "box", "flat", "tank", "dump"],
	),
	cab: n(
		"how long its cabin is, from the windscreen's foot; only if there is something behind it",
		1.6,
		1.1,
		3,
	),
	tall: n("how high a box on it is, from the ground", 2.9, 1.8, 3.8),
	panes: w("whether there are windows behind the front doors", "all", [
		"all",
		"front",
	]),
	clad: w("how high up it is bare dark plastic", "none", [
		"none",
		"sills",
		"arches",
		"bumpers",
	]),
	lamp: w(
		"its headlamps: two blocks, a slit, round ones, rows of dots, ovals in the wings, folded away under a lid, swept back up the wings, or low in the bumper",
		"block",
		["block", "slit", "round", "dots", "oval", "hidden", "swept", "low"],
	),
	intake: w(
		"the opening in its bumper: right across, three of them, or slots at its ends",
		"wide",
		["wide", "three", "slots"],
	),
	grille: w(
		"its grille: slats, upright bars, a net, none, one mouth from the bonnet down to the chin, a board under the windscreen, or a frame round the lamps as well",
		"slats",
		["slats", "bars", "net", "none", "mouth", "board", "frame"],
	),
	span: w(
		"how far its grille reaches: from lamp to lamp, or only in the middle",
		"wide",
		["wide", "middle"],
	),
	tail: w(
		"its tail lamps: two blocks, tall ones, a band right across, wide ones on either side of the plate, four rings, or posts up beside the rear window",
		"block",
		["block", "tall", "band", "wide", "rings", "post"],
	),
	bumper: w(
		"its bumpers: of one piece with the body, with a ledge round them, or bars of their own before it",
		"one",
		["one", "ledge", "bar"],
	),
	vents: w(
		"openings for air: none, behind the front wheels and in the bonnet, or in the lid under the rear window",
		"none",
		["none", "wings", "lid"],
	),
	wheel: w("its wheels", "five", [
		"five",
		"eight",
		"ten",
		"turbine",
		"disc",
		"steel",
	]),
	paint: w("its colour", "silver", paints),
	wing: w("something on its tail to hold it down", "none", [
		"none",
		"lip",
		"wing",
	]),
	rails: w("rails on its roof", "none", ["none", "rails"]),
	spare: w("a spare wheel on its back", "none", ["none", "wheel"]),
	axles: w("how many axles are behind", "one", ["one", "two"]),
	pipes: w("the ends of its exhaust that are seen", "none", [
		"none",
		"two",
		"four",
	]),
	slide: w("its rear doors: on hinges, or on a rail along its side", "hinge", [
		"hinge",
		"rail",
	]),
} as const;
export type CarValues = Asked<typeof values>;
type Some = Partial<CarValues>;

/** Those to begin from, and more between them. The first eight are no maker's: each is the middle of what its kind measures. */
export const kinds = {
	sedan: {},
	sports: {
		long: 4.42,
		wide: 1.9,
		high: 1.24,
		between: 2.6,
		front: 0.92,
		tyre: 0.68,
		clear: 0.12,
		belt: 0.665,
		hood: 0.6,
		deck: 1.06,
		cowl: 0.62,
		rake: 63,
		boot: 0.24,
		back: 70,
		round: 0.85,
		lean: 0.9,
		tuck: 0.25,
		flare: 0.05,
		wedge: 0.05,
		doors: "2",
		lamp: "slit",
		grille: "none",
		tail: "band",
		wheel: "ten",
		paint: "wine",
		wing: "lip",
		fold: 0.8,
		mouth: 0.6,
		intake: "three",
		eye: 0.6,
		brow: 0.75,
	},
	hatch: {
		long: 3.92,
		wide: 1.72,
		high: 1.48,
		between: 2.5,
		front: 0.8,
		tyre: 0.64,
		wedge: 0.06,
		fold: 0.6,
		mouth: 0.5,
		intake: "three",
		span: "middle",
		eye: 0.8,
		brow: 0.8,
		belt: 0.63,
		hood: 0.72,
		deck: 1,
		cowl: 0.3,
		rake: 57,
		boot: 0,
		back: 31,
		round: 0.7,
		lean: 0.5,
		tuck: 0.14,
		wheel: "five",
		paint: "sky",
		lamp: "block",
		grille: "net",
		tail: "tall",
	},
	wagon: {
		long: 4.72,
		high: 1.49,
		between: 2.76,
		belt: 0.63,
		boot: 0,
		back: 34,
		deck: 1,
		round: 0.5,
		rails: "rails",
		paint: "navy",
		lamp: "slit",
		wheel: "ten",
		fold: 0.75,
		mouth: 0.45,
		span: "middle",
		eye: 0.9,
		brow: 0.7,
	},
	offroad: {
		long: 4.25,
		wide: 1.86,
		high: 1.86,
		between: 2.62,
		front: 0.76,
		tyre: 0.79,
		clear: 0.3,
		belt: 0.635,
		hood: 0.93,
		deck: 1,
		cowl: 0.5,
		rake: 27,
		boot: 0,
		back: 5,
		round: 0.18,
		lean: 0.12,
		tuck: 0.07,
		flare: 0.06,
		wedge: 0,
		fold: 0.7,
		mouth: 0.3,
		clad: "bumpers",
		lamp: "round",
		grille: "bars",
		tail: "tall",
		wheel: "steel",
		paint: "moss",
		spare: "wheel",
		rails: "rails",
	},
	van: {
		long: 4.72,
		wide: 1.74,
		high: 1.88,
		between: 2.85,
		front: 0.86,
		tyre: 0.64,
		clear: 0.17,
		belt: 0.55,
		hood: 0.8,
		deck: 1,
		cowl: -0.02,
		rake: 52,
		boot: 0,
		back: 12,
		round: 0.45,
		lean: 0.4,
		tuck: 0.1,
		wedge: 0.01,
		fold: 0.35,
		mouth: 0.55,
		eye: 0.3,
		brow: 0.35,
		lamp: "dots",
		grille: "slats",
		tail: "tall",
		paint: "white",
		wheel: "turbine",
	},
	pickup: {
		long: 5.3,
		wide: 1.88,
		high: 1.8,
		between: 3.2,
		front: 0.9,
		tyre: 0.79,
		clear: 0.33,
		belt: 0.64,
		hood: 0.88,
		deck: 1,
		cowl: 0.42,
		rake: 50,
		back: 14,
		round: 0.3,
		lean: 0.2,
		tuck: 0.12,
		flare: 0.045,
		wedge: 0,
		fold: 0.8,
		mouth: 0.35,
		intake: "three",
		eye: 0.35,
		brow: 0.9,
		load: "bed",
		cab: 2.15,
		clad: "sills",
		lamp: "block",
		grille: "net",
		wheel: "five",
		paint: "graphite",
	},
	truck: {
		long: 6.2,
		wide: 2.05,
		high: 2.25,
		between: 3.35,
		front: 1.08,
		tyre: 0.8,
		clear: 0.42,
		belt: 0.56,
		hood: 0.86,
		cowl: -0.88,
		rake: 17,
		back: 2,
		round: 0.3,
		lean: 0.12,
		tuck: 0.07,
		flare: 0.0,
		wedge: 0,
		fold: 0.3,
		mouth: 0.25,
		intake: "slots",
		eye: 0.4,
		brow: 0.2,
		doors: "2",
		load: "box",
		cab: 1.62,
		tall: 2.9,
		clad: "sills",
		lamp: "block",
		grille: "slats",
		wheel: "steel",
		paint: "white",
	},
	// Those that are named after a car keep to what its maker says that it measures, and to what one knows it by.
	"trueno-86": {
		long: 4.205,
		wide: 1.625,
		high: 1.335,
		between: 2.4,
		front: 0.8,
		tyre: 0.59,
		clear: 0.15,
		belt: 0.63,
		hood: 0.72,
		deck: 1.02,
		cowl: 0.4,
		rake: 58,
		boot: 0.2,
		back: 63,
		round: 0.08,
		lean: 0.5,
		tuck: 0.16,
		flare: 0.012,
		fold: 1,
		wedge: 0.01,
		doors: "2",
		lamp: "hidden",
		grille: "none",
		intake: "slots",
		mouth: 0.4,
		brow: 0.7,
		clad: "bumpers",
		tail: "wide",
		wheel: "eight",
		wing: "lip",
		paint: "white",
		bumper: "ledge",
	},
	"porsche-911": {
		long: 4.519,
		wide: 1.852,
		high: 1.298,
		between: 2.45,
		front: 1,
		tyre: 0.7,
		clear: 0.115,
		belt: 0.655,
		hood: 0.64,
		deck: 0.9,
		cowl: 0.5,
		rake: 62,
		boot: 0.3,
		back: 71.5,
		round: 1,
		lean: 1,
		tuck: 0.27,
		crest: 0.085,
		flare: 0.03,
		hips: 0.08,
		fold: 0.1,
		wedge: 0.02,
		doors: "2",
		lamp: "oval",
		grille: "none",
		intake: "three",
		mouth: 0.55,
		brow: 1,
		tail: "band",
		wheel: "ten",
		wing: "lip",
		pipes: "two",
		paint: "silver",
		vents: "lid",
	},
	"gt-r": {
		long: 4.71,
		wide: 1.895,
		high: 1.37,
		between: 2.78,
		front: 0.97,
		tyre: 0.71,
		clear: 0.125,
		belt: 0.67,
		hood: 0.84,
		deck: 1.05,
		cowl: 0.6,
		rake: 62,
		boot: 0.24,
		back: 69,
		round: 0.42,
		lean: 0.55,
		tuck: 0.2,
		flare: 0.05,
		hips: 0.03,
		fold: 0.85,
		wedge: 0.03,
		doors: "2",
		lamp: "swept",
		eye: 0,
		brow: 1,
		grille: "mouth",
		span: "middle",
		intake: "slots",
		mouth: 0.7,
		tail: "rings",
		wheel: "ten",
		wing: "wing",
		pipes: "four",
		paint: "graphite",
		vents: "wings",
	},
	"step-wagon": {
		long: 4.8,
		wide: 1.75,
		high: 1.84,
		between: 2.89,
		front: 0.84,
		tyre: 0.655,
		clear: 0.15,
		belt: 0.555,
		hood: 0.95,
		deck: 1,
		cowl: -0.28,
		rake: 36,
		boot: 0,
		back: 5,
		round: 0.14,
		lean: 0.25,
		tuck: 0.03,
		flare: 0.008,
		fold: 0.2,
		wedge: 0,
		lamp: "block",
		eye: 0.15,
		brow: 0.95,
		grille: "slats",
		span: "wide",
		mouth: 0.22,
		tail: "post",
		slide: "rail",
		wheel: "turbine",
		paint: "white",
	},
	"land-cruiser": {
		long: 4.66,
		wide: 1.87,
		high: 1.92,
		between: 2.73,
		front: 0.74,
		tyre: 0.777,
		clear: 0.3,
		belt: 0.62,
		hood: 1,
		deck: 1,
		cowl: 0.62,
		rake: 20,
		boot: 0,
		back: 4,
		round: 0,
		lean: 0,
		tuck: 0.05,
		flare: 0.09,
		fold: 0.9,
		wedge: 0,
		lamp: "round",
		grille: "frame",
		span: "middle",
		intake: "slots",
		mouth: 0.3,
		brow: 0.95,
		clad: "bumpers",
		tail: "tall",
		wheel: "steel",
		spare: "wheel",
		paint: "sand",
		bumper: "bar",
	},
	dump: {
		long: 7.65,
		wide: 2.49,
		high: 3,
		between: 4.55,
		front: 1.36,
		tyre: 1.02,
		clear: 0.52,
		belt: 0.615,
		hood: 0.95,
		cowl: -1.12,
		rake: 9,
		back: 2,
		round: 0.16,
		lean: 0.06,
		tuck: 0.05,
		flare: 0,
		fold: 0.2,
		wedge: 0,
		doors: "2",
		load: "dump",
		cab: 1.95,
		tall: 2.35,
		axles: "two",
		clad: "sills",
		lamp: "low",
		eye: 0.35,
		brow: 0.05,
		grille: "board",
		intake: "slots",
		mouth: 0.25,
		wheel: "steel",
		paint: "sky",
	},
} satisfies Record<string, Some>;

/** How far behind the foot of the windscreen a door has to start at least that does not start there, on a car with openings behind its front wheels. */
export const LATER = 0.14;
/** How far a bumper stands out from the body behind it. */
export const standing = { one: 0, ledge: 0.02, bar: 0.085 } as const;
/** An opening over a wheel: where its middle is, and how far out it is cut. */
export type Arch = { z: number; y: number; r: number };
export type Frame = ReturnType<typeof framed>;

export function framed(given: Readonly<Record<string, unknown>>, far = false) {
	const v: { -readonly [K in keyof CarValues]: CarValues[K] } = {
		...understood(values, given),
	};
	const told: string[] = [];
	/** Keeps a place where the others leave room for it, and says so if that is not where it was asked for. */
	const kept = (what: string, value: number, low: number, high: number) => {
		const own = clamp(value, low, Math.max(low, high));
		if (Math.abs(own - value) > 0.02)
			told.push(`${what} ${value.toFixed(2)} -> ${own.toFixed(2)}`);
		return own;
	};
	const loaded = v.load !== "none";
	const tyre = kept("tyre", v.tyre, 0.5, v.high * 0.56);
	const wheel = tyre / 2;
	const clear = kept("clear", v.clear, 0.09, wheel * 1.15);
	const gap = 0.024 + clear * 0.13;
	const arch = wheel + gap;
	/** How far before and behind the middle of them each of two rear axles is. */
	const twin =
		v.axles === "two" && loaded && v.load !== "bed" ? wheel + 0.07 : 0;
	const belt = Math.max(
		kept("belt", v.belt * v.high, wheel + arch + 0.11, v.high - 0.3),
		clear + 0.3,
	);
	const high = Math.max(v.high, belt + 0.3);
	/** How far the corners of its nose and of its tail lie behind the middle of them. */
	const bow = mix(0.03, 0.27, v.round) * (loaded && v.cowl < -0.3 ? 0.5 : 1);
	const tailBow = mix(0.02, 0.16, v.round) * (loaded ? 0.12 : 1);
	const least0 = arch + 0.1 + bow;
	// (Behind a cabin there is room for something.)
	const long = kept(
		"long",
		v.long,
		loaded
			? Math.max(v.front, least0) +
					Math.max(v.cowl + 1.1, arch + 0.15) +
					(v.load === "bed" ? arch * 2 : twin * 2) +
					1.4
			: least0 + arch * 3 + 0.89 + tailBow,
		99,
	);
	const [zf, zr] = [long / 2, -long / 2];
	const nose = kept(
		"front",
		v.front,
		least0,
		Math.min(long * 0.3, loaded ? 99 : long - arch * 3 - 0.89 - tailBow),
	);
	const between = kept(
		"between",
		v.between,
		arch * 2 + 0.75,
		long - nose - arch - 0.14 - tailBow - twin,
	);
	const front: Arch = { z: zf - nose, y: wheel, r: arch };
	const rear: Arch = { z: front.z - between, y: wheel, r: arch };
	/** Where its rear axles are: two of them stand close together, on either side of that place. */
	const axles = twin ? [rear.z + twin, rear.z - twin] : [rear.z];
	if (v.axles === "two" && !twin) told.push("axles: one");
	// (What sits on a tail is not there if something is loaded in its place.)
	if (loaded)
		for (const [what, none] of [
			["tail", "block"],
			["wing", "none"],
			["spare", "none"],
			["rails", "none"],
			["pipes", "none"],
			["slide", "hinge"],
		] as const)
			if (v[what] !== none) told.push(`${what}: ${none}`);
	if (loaded && given["boot"]) told.push("boot: 0");
	/** Another word in the place of one that this car has no room for. */
	const instead = <K extends keyof CarValues>(what: K, it: CarValues[K]) => {
		told.push(`${what}: ${it}`);
		v[what] = it;
	};
	if (!loaded && v.spare === "wheel" && ["band", "rings"].includes(v.tail))
		instead("tail", "tall");
	if (!loaded && v.boot >= 0.12 && v.tail === "post") instead("tail", "block");
	if (v.lamp === "low" && v.bumper !== "one") instead("lamp", "block");
	if (v.vents === "lid" && (loaded || v.boot < 0.12)) instead("vents", "none");
	if (v.vents === "wings" && v.cowl < -0.3) instead("vents", "none");
	// (Over the wheels it is as wide as it is asked to be, and between them that much less.)
	const half = v.wide / 2 - 0.011 - (v.flare + v.hips) * 0.24;
	const depth = mix(0.05, 0.3, v.round);
	const cowl = kept("cowl", v.cowl, -nose + bow + 0.05, between * 0.32);
	// (Lids over lamps come up out of a bonnet, and need one that long.)
	if (v.lamp === "hidden" && nose - bow + cowl < 0.3) instead("lamp", "block");
	/** The foot of the windscreen at the side, and how far that bows forward in the middle. */
	const a = front.z - cowl;
	// (Openings behind the wheels need room before the doors, or doors that can start behind them.)
	const late = a - (front.z - arch * 1.02 - 0.2);
	if (v.vents === "wings" && late > 0.012 && late <= LATER)
		instead("vents", "none");
	const screen = Math.min(
		mix(0.07, 0.3, v.round * smooth(5, 50, v.rake)),
		zf - bow * 0.4 - a - 0.02,
	);
	const rise = high - belt;
	/** What its roof falls from the middle to the rail over the doors. */
	const fall = mix(0.035, 0.085, v.round);
	const up = rise - fall;
	const end = loaded
		? kept(
				"cab end",
				a - v.cab,
				v.load === "bed" ? rear.z + arch + 0.12 : zr + 1.2,
				Math.min(a - 1.1, front.z - arch - 0.15),
			)
		: zr;
	// The foot of the rear window at the side. It is at the corner of the tail, or so far before it that there is a lid between.
	const boot = v.boot < 0.12 || loaded ? 0 : v.boot;
	const d = boot ? end + boot + tailBow : end + tailBow;
	const least = v.doors === "4" ? 1.75 : 1.02;
	const foot = Math.max(least, 0.55 * (a - d));
	// The windscreen and the rear window lean as far as the roof between them stays long enough.
	const lean = {
		a: Math.tan((v.rake * Math.PI) / 180) * up,
		d: Math.tan((v.back * Math.PI) / 180) * up,
	};
	const room = a - d - Math.max(loaded ? 0.7 : 0.75, foot * 0.42);
	const less = Math.min(1, room / (lean.a + lean.d));
	if (less < 0.97) told.push(`rake and back x ${less.toFixed(2)}`);
	const roof = { a: a - lean.a * less, d: d + lean.d * less };
	return {
		v,
		told,
		/** It is to be seen from afar: what is small in it is made of less. */
		far,
		loaded,
		wheel,
		clear,
		belt,
		high,
		zf,
		zr,
		nose,
		front,
		rear,
		axles,
		half,
		depth,
		bow,
		tailBow,
		a,
		d,
		end,
		boot,
		screen,
		rise,
		fall,
		up,
		roof,
		/** How far the upper edge of its nose lies behind the bumper: no further than leaves room before the wheel. */
		nosed: Math.min(
			mix(0.045, 0.24, v.lean),
			Math.max(0.03, (nose - bow - arch) * 0.45),
		),
		/** The driver sits over the front wheels, and has the door there. */
		over: a > front.z + 0.3,
		/** The edge of its shoulder along the side: over a wheel no lower than leaves some skin above the opening. */
		top(z: number) {
			const own = this.line(z);
			let most = own;
			for (const w of loaded ? [front] : [front, rear]) {
				const over = w.y + w.r + 0.085 - 0.42 * w.r * ((z - w.z) / w.r) ** 2;
				const d = over - own;
				most = Math.max(most, own + (d + Math.hypot(d, 0.05)) / 2 - 0.004);
			}
			// (And its front wings may stand over the bonnet, highest over the axle.)
			const crest =
				v.crest *
				smooth(a, mix(a, front.z, 0.9), z) *
				mix(1, 0.55, smooth(front.z, zf, z));
			return Math.min(most, Math.max(own, belt + 0.02)) + crest;
		},
		/** The same without the wheels: what the bonnet keeps to in its middle. */
		line(z: number) {
			const nosey = mix(clear, belt, v.hood);
			const tail = mix(clear, belt, v.deck);
			if (z > a) {
				const t = clamp((z - a) / Math.max(0.05, zf - a));
				return mix(belt, nosey, t ** 1.55);
			}
			const back = clamp((a - z) / Math.max(0.1, a - d));
			const own = belt + v.wedge * smooth(0.1, 1, back);
			return z < d && boot
				? mix(own, tail, smooth(0, 1, (d - z) / Math.max(0.05, d - end)))
				: own;
		},
		/** Half its width at the widest place of the side. */
		wideAt(z: number) {
			const nosey = clamp((z - front.z) / (zf - front.z));
			const tail = loaded ? 0 : clamp((rear.z - z) / (rear.z - zr));
			return (
				half -
				(v.flare + v.hips) * 0.55 -
				half * mix(0.015, 0.13, v.round) * nosey ** 2.2 -
				half * mix(0.01, 0.1, v.round) * tail ** 2.2
			);
		},
		/** The roof over the middle: highest a little before its middle, and lower to both ends. */
		roofAt(z: number) {
			const t = clamp((roof.a - z) / (roof.a - roof.d));
			const [f, r] = [
				mix(0.012, 0.05, v.round),
				mix(0.008, 0.075, v.round) * (loaded ? 0.4 : 1),
			];
			return (
				high - (t < 0.4 ? f * (1 - t / 0.4) ** 2 : r * ((t - 0.4) / 0.6) ** 2)
			);
		},
	};
}
