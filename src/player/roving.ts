/**
 * A lens that is free to go where there is room: near the ground, slowly round somebody, at the side of a horse, or over
 * its back (../play/camera.ts). Where it is follows from how all stood as it was cut to, and from the seconds since: so
 * it stays on its line while they move, and is the same whichever picture was drawn before.
 */
import { MathUtils } from "three";
import { apart, onStage } from "../play/ways";
import { eyesAt, hasRoom, type Scene, type StagePlan, TAKES } from "../play";
import { bodyOf } from "../play/creatures";
import { own, type Spot, type Within } from "../play/registered";
import type { Seen } from "./drawn";
import { type Heights, WIDE } from "./near";

type Stage = Pick<StagePlan, "shots" | "opening" | "around" | "within">;
type Camera = NonNullable<Scene["camera"]>;
type Stood = NonNullable<Camera["stood"]>;
type Looked = Pick<Scene, "of"> & Partial<Pick<Scene, "people" | "things">>;

const DEGREES = Math.PI / 180;
const turned = (it: number) =>
	it - 2 * Math.PI * Math.round(it / (2 * Math.PI));
const gap = (a: Spot, b: Spot) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const towards = (a: Spot, b: Spot) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const from = ([x, z]: Spot, angle: number, far: number): Spot => [
	x + far * Math.sin(angle),
	z + far * Math.cos(angle),
];

/** What is looked at, and from where it would best be. */
type Aim = {
	at: Spot;
	/** Metres over the ground of what is looked at, and of the lens. */
	to: number;
	eye: number;
	/** Metres from the middle of the picture to its upper edge, and through what lens. */
	half: number;
	fov: number;
	/** Which ways from there the lens would be best, and the furthest that it may be from the nearest of them. */
	best: readonly number[];
	most: number;
	/** How far it goes round, from one side of that place to the other. */
	sweep?: number;
	/** Places that it has to have room at as well: whoever goes is gone with. */
	along?: readonly Spot[];
	/** Whose body is seen, and hides nothing of itself. */
	what?: string;
	who?: string;
};
/** Metres round a lens in which nobody is, and of a person that hide what is behind them. */
const [CLEAR, BROAD] = [0.75, 0.3];
/** It comes nearer than it should be rather than not at all. */
const NEARER = [1, 0.86, 0.74, 0.62];
const STEP = 7.5 * DEGREES;
/** From where those who watch are it goes no further round than this, where nothing is known of what is there. */
const ROUND = 70 * DEGREES;

/** The place for the lens: an angle from what is looked at, and metres from there; the first is the best of all. */
function placed(aim: Aim, { people, creatures }: Stood, stage: Stage) {
	const { at, best, most, sweep = 0, along = [at], half, fov, what, who } = aim;
	const { within } = stage;
	const open = own(stage.shots, stage.opening)!;
	const seat: Spot = [open.eye[0], open.eye[2]];
	const full = half / Math.tan((fov * DEGREES) / 2);
	const bodies = creatures.flatMap((it) =>
		bodyOf(it.is, it).map((body) => ({ ...body, what: it.what })),
	);
	const others = people.filter((it) => it.who !== who);
	let found: { cost: number; angle: number; far: number } | undefined;
	for (const [k, part] of NEARER.entries()) {
		const far = full * part;
		for (let turn = -Math.PI; turn < Math.PI; turn += STEP) {
			const off = Math.min(...best.map((it) => Math.abs(turned(turn - it))));
			if (off > most) continue;
			const turns = sweep
				? [-0.5, -0.25, 0, 0.25, 0.5].map((it) => turn + it * sweep)
				: [turn];
			let bad = 0;
			let free = true;
			for (const place of along)
				for (const angle of turns) {
					const lens = from(place, angle, far);
					const room = within
						? hasRoom(within, lens)
						: stage.around ||
							(Math.abs(turned(angle - towards(place, seat))) < ROUND &&
								far < gap(place, seat));
					if (!room) free = false;
					if (!free) break;
					for (const { from: a, to: b, wide, what: whose } of bodies) {
						if (apart([lens, lens], [a, b]) < wide / 2 + 0.35) free = false;
						else if (whose !== what && apart([lens, place], [a, b]) < wide / 2)
							bad++;
					}
					for (const { at: there } of others) {
						const near = gap(lens, there);
						if (near < CLEAR) bad += 2;
						// (Whoever is right at it is seen with it.)
						else if (
							near < 0.7 * far &&
							apart([lens, place], [there, there]) < BROAD
						)
							bad++;
					}
				}
			if (!free) continue;
			const cost =
				off +
				0.3 * Math.abs(turned(turn - towards(at, seat))) +
				(2.5 * bad) / (along.length * turns.length) +
				0.5 * k;
			if (!found || cost < found.cost) found = { cost, angle: turn, far };
		}
	}
	return found;
}
/** The picture from there. */
function seenFrom(
	{ at, to, eye, half }: Pick<Aim, "at" | "to" | "eye" | "half">,
	{ angle, far }: { angle: number; far: number },
	{ groundAt }: Heights,
): Seen {
	const [x, z] = from(at, angle, far);
	const ground = groundAt(...at);
	const high = Math.max(ground + eye, groundAt(x, z) + 0.12);
	const off = Math.hypot(far, high - ground - to);
	return {
		eye: [x, high, z],
		to: [at[0], ground + to, at[1]],
		fov: (2 * Math.atan(half / off)) / DEGREES,
	};
}
const come = (since: number, long: number) =>
	MathUtils.smoothstep(since, 0, long);

/** Seconds in which it comes nearer, or goes round somebody, or a horse, which is longer; and how far round that is. */
const COMES = 8;
const GOES = { long: 11, longer: 16, sweep: 42 * DEGREES };

/** Seconds in which a lens that goes all the way round sets off, and as long comes to rest. */
const SOFT = 1.6;
/** How much of the way round is behind it so many seconds after the cut: as fast all along, but for how it begins and ends. */
export function wentRound(since: number) {
	const [long, soft] = [TAKES["all-round"], SOFT];
	const t = MathUtils.clamp(since, 0, long);
	const left = long - t;
	const begun = t < soft ? t ** 2 / (2 * soft) : t - soft / 2;
	const over = left < soft ? (soft - left) ** 2 / (2 * soft) : 0;
	return (begun - over) / (long - soft);
}

/** Degrees from where it looks at which each side of it is seen; and where it is seen from if nothing is said. */
const FROM = { front: 30, side: 86, back: 142, none: 55 };

/** Something alive: its head, its foot, all of it, or as it goes. */
export function creatureSeen({
	camera,
	scene,
	stage,
	heights,
	aspect,
}: Asked): Seen | undefined {
	const { how, of: name, stood, since, near = {} } = camera;
	const one = stood?.creatures.find(({ what }) => what === name);
	if (!stood || !one || aspect < 1) return undefined;
	const { is, at, yaw } = one;
	const now = scene.things?.get(name!);
	const { high, head, foot } = is;
	const headAt = onStage(one, head);
	const wide = Math.max(1, WIDE / aspect);
	/** From before it, from its side or from behind, if the work says so; else as each is best. */
	const best = (off: number) =>
		near.from === undefined ? sides(off) : sides(FROM[near.from]);
	const level = { low: 0.3, eye: 1, high: 1.7, above: 1.7 }[
		near.height ?? "eye"
	];
	const taken = (aim: Aim, much = 1) => {
		const place = placed(
			{ ...aim, half: aim.half * wide, what: name! },
			stood,
			stage,
		);
		return (
			place &&
			seenFrom({ ...aim, half: aim.half * wide * much }, place, heights)
		);
	};
	const sides = (off: number) => [yaw + off * DEGREES, yaw - off * DEGREES];
	switch (how) {
		case "face":
		case "over-shoulder": {
			// (Of its chest and up its neck is seen as well.)
			const neck = near.size === "chest";
			return taken({
				at: neck ? onStage(one, [0, 0, 0.8 * head[2]]) : headAt,
				to: head[1] - (neck ? 0.16 * high : 0.06),
				eye: (head[1] + 0.05) * level,
				half: (neck ? 0.46 : 0.27) * high,
				fov: neck ? 24 : 20,
				best: best(42),
				most: 50 * DEGREES,
			});
		}
		case "push-in": {
			const middle = onStage(one, [0, 0, 0.45 * head[2]]);
			const aim: Aim = {
				at: middle,
				to: 0.72 * high,
				eye: 0.95 * high,
				half: 0.76 * high,
				fov: 26,
				best: sides(48),
				most: 45 * DEGREES,
			};
			const place = placed(
				{ ...aim, half: aim.half * wide, what: name! },
				stood,
				stage,
			);
			if (!place) return undefined;
			const much = come(since, COMES);
			const mix = (a: number, b: number) => a + (b - a) * much;
			const lens = from(middle, place.angle, place.far);
			const aims: Spot = [mix(middle[0], headAt[0]), mix(middle[1], headAt[1])];
			const far = gap(aims, lens) * mix(1, 0.62);
			return seenFrom(
				{
					at: aims,
					to: mix(aim.to, head[1] - 0.05),
					eye: mix(aim.eye, head[1] + 0.05),
					half: wide * mix(aim.half, 0.3 * high),
				},
				{ angle: towards(aims, lens), far },
				heights,
			);
		}
		case "low": {
			const at = onStage(one, [foot[0], 0, foot[2] + 0.05]);
			const aim = { at, to: 0.36, eye: 0.2, half: 0.5, fov: 32 };
			// (From before and from the side of the foot that it strikes with; and slowly nearer.)
			return taken(
				{ ...aim, best: [yaw - 28 * DEGREES], most: 62 * DEGREES },
				1 - 0.2 * come(since, COMES),
			);
		}
		case "all-round":
		case "round": {
			const at = onStage(one, [0, 0, 0.35 * head[2]]);
			const aim: Aim = {
				at,
				to: 0.7 * high,
				eye: 1.02 * high,
				half: 0.9 * high,
				fov: 30,
				best: sides(38),
				most: 70 * DEGREES,
			};
			const free = (sweep: number) =>
				placed(
					{ ...aim, half: aim.half * wide, what: name!, sweep },
					stood,
					stage,
				);
			const circle = how === "all-round" && free(2 * Math.PI);
			// (Where there is no room for all of it, it goes round as far as it else does.)
			const place = circle || free(GOES.sweep);
			if (!place) return undefined;
			const seat = own(stage.shots, stage.opening)!.eye;
			// (It ends rather before it than beside it.)
			const way =
				Math.sign(turned(yaw - place.angle)) || Math.sign(seat[0] - at[0]) || 1;
			const angle =
				place.angle +
				way *
					(circle
						? 2 * Math.PI * wentRound(since)
						: GOES.sweep * (come(since, GOES.longer) - 0.5));
			return seenFrom(
				{ ...aim, half: aim.half * wide },
				{ ...place, angle },
				heights,
			);
		}
		default: {
			// As it goes its lens goes at its side, always the same way from it.
			if (!now?.at || now.yaw === undefined) return undefined;
			const along = camera.along ?? [at];
			const goes = along.length > 1 ? towards(along[0]!, along.at(-1)!) : yaw;
			const off = FROM[near.from ?? "none"] * DEGREES;
			const aim: Aim = {
				at: along[Math.floor(along.length / 2)]!,
				to: 0.66 * high,
				eye: 0.9 * high * level,
				half: (near.size === "far" ? 1.9 : 0.95) * high,
				fov: 30,
				best: [goes + off, goes - off],
				most: 80 * DEGREES,
				along,
			};
			const place = placed(
				{ ...aim, half: aim.half * wide, what: name! },
				stood,
				stage,
			);
			if (!place) return undefined;
			const here = onStage({ at: now.at, yaw: now.yaw }, [0, 0, 0.4 * head[2]]);
			return seenFrom(
				{ ...aim, at: here, half: aim.half * wide },
				place,
				heights,
			);
		}
	}
}

type Asked = {
	camera: Camera;
	scene: Looked;
	stage: Stage;
	heights: Heights;
	aspect: number;
};
/** One person, from near the ground or slowly round them. */
export function personSeen({ camera, scene, stage, heights, aspect }: Asked) {
	const { how, stood, since } = camera;
	const [head] = scene.of?.heads ?? [];
	const one = stood?.people.find(({ who }) => who === head?.who);
	if (!stood || !head || !one || aspect < 1) return undefined;
	const { at, yaw } = one;
	const eyes = eyesAt(heights.eyes(head.who), head.sits) + (head.lift ?? 0);
	const wide = Math.max(1, WIDE / aspect);
	const low = how === "low";
	const aim: Aim = low
		? {
				at,
				to: 0.6 * eyes,
				eye: 0.22,
				half: (0.72 * eyes + 0.08) * wide,
				fov: 34,
				best: [yaw + 24 * DEGREES, yaw - 24 * DEGREES],
				most: 60 * DEGREES,
				who: head.who,
			}
		: {
				at,
				to: eyes - 0.28,
				eye: eyes - 0.05,
				half: 0.72 * wide,
				fov: 28,
				best: [yaw + 20 * DEGREES, yaw - 20 * DEGREES],
				most: 60 * DEGREES,
				sweep: GOES.sweep,
				who: head.who,
			};
	const place = placed(aim, stood, stage);
	if (!place) return undefined;
	if (low) {
		const much = 1 - 0.1 * come(since, COMES);
		return seenFrom({ ...aim, half: aim.half * much }, place, heights);
	}
	const way = Math.sign(turned(yaw - place.angle)) || 1;
	const angle = place.angle + way * GOES.sweep * (come(since, GOES.long) - 0.5);
	return seenFrom(aim, { ...place, angle }, heights);
}

/** The face of somebody over the back of what is alive and stands between them and the lens. */
export function overBack({ camera, scene, stage, heights, aspect }: Asked) {
	const { over, stood } = camera;
	const [head] = scene.of?.heads ?? [];
	const one = stood?.creatures.find(({ what }) => what === over);
	if (!stood || !head || !one || aspect < 1) return undefined;
	const { is } = one;
	const eyes = eyesAt(heights.eyes(head.who), head.sits) + (head.lift ?? 0);
	const side = towards(one.at, head.at) - one.yaw;
	const beyond = Math.sin(side) > 0 ? -1 : 1;
	const room = (at: Spot, within: Within | undefined) =>
		!within || hasRoom(within, at);
	const busy = stood.people.filter(({ who }) => who !== head.who);
	for (const far of [1.15, 0.95, 0.8])
		for (const along of [0.1, 0.3, -0.15, 0.45]) {
			const lens = onStage(one, [beyond * far, 0, along]);
			if (
				!room(lens, stage.within) ||
				busy.some(
					({ at }) =>
						gap(at, lens) < CLEAR || apart([lens, head.at], [at, at]) < BROAD,
				)
			)
				continue;
			const ground = heights.groundAt(...head.at);
			const off = gap(lens, head.at);
			const half = Math.max(0.42, 0.2 * off);
			return {
				eye: [lens[0], heights.groundAt(...one.at) + is.high + 0.3, lens[1]],
				to: [head.at[0], ground + eyes - 0.14, head.at[1]],
				fov: (2 * Math.atan(half / off)) / DEGREES,
			} satisfies Seen;
		}
	return undefined;
}
