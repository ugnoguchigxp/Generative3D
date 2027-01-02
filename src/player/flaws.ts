/** What is amiss in a picture of people: a head that is cut off at its edge, one behind another, one that is before all. */
import { MathUtils } from "three";
import { eyesAt, type Subject } from "../play";
import type { Within } from "../play/registered";
import type { Seen } from "./drawn";
import type { Heights } from "./near";

type V = Seen["eye"];
/** Where somebody's eyes are, and how many times as large as others they are. */
export type Head = { at: V; times: number };

/** The height of a seat, of the metres that the eyes of whoever sits there are over the ground as they stand. */
const SAT = 0.55;
/** Metres from the middle of a head to its rim, and to that of the shoulders. */
const RIM = { head: 0.17, body: 0.42 };
/** How bad it is in a picture, of one who is no part of it: that their head is cut off at the edge, that it is over the edge and the body is not, that it is in front, that it looks out from behind another. */
const STRAYS = { cut: 0.6, headless: 0.8, before: 0.5, behind: 0.45 };
/** And of those whom it is of: that one is not in it, that somebody is before their face. */
const OWN = { out: 1.5, hidden: 1.1 };
/** From this part of the picture's height on a head is one that anybody sees; and more than this whoever is only looked past is not to take, and how bad it is if they do. */
const PLAIN = 0.07;
const PAST = { most: 0.4, costs: 2.5, gone: 0.35 };
/** The same of a head that is no part of it, and is before all. */
const LOOMS = { most: 0.28, costs: 3 };

export const headsOf = (
	by: NonNullable<Subject["by"]>,
	{ groundAt, eyes }: Heights,
): Head[] =>
	by.map(({ who, at: [x, z], sits, lift = 0 }) => ({
		at: [x, groundAt(x, z) + eyesAt(eyes(who), sits, SAT) + lift, z],
		times: 1,
	}));

/** Where places are in a picture: metres before the lens, to the side and up from its middle there, and how far it goes to its edges. */
function placing({ eye, to, fov }: Seen, aspect: number) {
	const line = Math.atan2(to[0] - eye[0], to[2] - eye[2]);
	const level = Math.hypot(to[0] - eye[0], to[2] - eye[2]);
	const tan = Math.tan(MathUtils.degToRad(fov) / 2);
	return ({ at: [x, y, z], times }: Head) => {
		const [a, b] = [x - eye[0], z - eye[2]];
		const far = a * Math.sin(line) + b * Math.cos(line);
		return {
			far,
			times,
			aside: a * Math.cos(line) - b * Math.sin(line),
			up: y - eye[1] - ((to[1] - eye[1]) / level) * far,
			high: tan * far,
			wide: tan * far * aspect,
		};
	};
}
type Placed = ReturnType<ReturnType<typeof placing>>;

/** How bad it is that somebody is there who is no part of it. */
function stray(
	{ far, aside, up, high, wide }: Placed,
	faces: readonly Placed[],
) {
	if (far < 0.3) return 0;
	const much = Math.min(1, RIM.head / high / PLAIN);
	const x = Math.abs(aside);
	if (up < -high - RIM.head || x > wide + RIM.body) return 0;
	if (up > high) return x < wide ? STRAYS.headless * much : 0;
	if (x > wide - RIM.head || Math.abs(up) > high - RIM.head)
		return STRAYS.cut * much;
	const bad = faces.map((it) => {
		const off = Math.abs(aside / far - it.aside / it.far);
		// (Right behind them, and not seen at all, is as bad.)
		if (far > it.far + 0.2)
			return off * far < RIM.head + RIM.body ? STRAYS.behind : 0;
		return far < it.far - 0.3 ? STRAYS.before : 0;
	});
	return Math.max(0, ...bad) * much;
}
/** What there is in a picture of those who are only there as well. */
export const straysOf =
	(others: readonly Head[], own: readonly Head[], aspect: number) =>
	(seen: Seen): number => {
		const place = placing(seen, aspect);
		const faces = own.map(place);
		return others.map(place).reduce((sum, it) => sum + stray(it, faces), 0);
	};

/** Whether the head or the shoulders of one are before the face of another. */
const covers = (one: Placed, face: Placed) =>
	one.far > 0.2 &&
	one.far < face.far - 0.15 &&
	Math.abs(one.aside / one.far - face.aside / face.far) * one.far <
		(one.up / one.far - 0.1 < face.up / face.far ? 0.26 : RIM.head) *
			one.times &&
	(one.up + RIM.head * one.times) / one.far > face.up / face.far - 0.02;

/** So much of a picture what stands right before the lens may take, and how bad it is if that is more. */
const BLOCKS = { near: 2.6, most: 0.1, costs: 2.5 };
/** How much of a picture is taken by what stands before the lens: nearer to it than half the way to whom it is of, or than that. */
function blocked(
	seen: Seen,
	aspect: number,
	stands: Within["stands"],
	far: number,
) {
	const place = placing(seen, aspect);
	const until = Math.min(far * 0.6, BLOCKS.near);
	return stands.reduce((sum, { from, to, wide, head = 2 }) => {
		const many = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.15);
		let [left, right, top] = [1, -1, -1];
		for (let i = 0; i <= many; i++) {
			const on = (k: 0 | 1) => from[k] + ((to[k] - from[k]) * i) / (many || 1);
			const it = place({ at: [on(0), head, on(1)], times: 1 });
			if (it.far < 0.15 || it.far > until) continue;
			left = Math.min(left, (it.aside - wide / 2) / it.wide);
			right = Math.max(right, (it.aside + wide / 2) / it.wide);
			top = Math.max(top, it.up / it.high);
		}
		const across = Math.min(1, right) - Math.max(-1, left);
		return sum + (Math.max(0, across) / 2) * ((Math.min(1, top) + 1) / 2);
	}, 0);
}

/** Whether any of a head is in the picture. */
const isSeen = ({ far, aside, up, high, wide, times }: Placed) =>
	far > 0.2 &&
	Math.abs(aside) < wide + RIM.head * times * 0.5 &&
	Math.abs(up) < high + RIM.head * times * 0.5;

/** All that is amiss in a picture: 0 if it is as it ought to be. */
export function flawsOf(
	seen: Seen,
	{
		own,
		past,
		others,
		stands = [],
	}: {
		own: readonly Head[];
		past?: Head | undefined;
		others: readonly Head[];
		stands?: Within["stands"];
	},
	aspect: number,
): number {
	const place = placing(seen, aspect);
	const faces = own.map(place);
	const before = past && place(past);
	const all = [...faces, ...(before ? [before] : []), ...others.map(place)];
	const unseen = faces.reduce((sum, it) => {
		const { far, aside, up, high, wide, times } = it;
		const r = 0.6 * RIM.head * times;
		const out =
			far < 0.2 || Math.abs(aside) > wide - r || Math.abs(up) > high - r;
		if (out) return sum + OWN.out;
		return all.some((one) => one !== it && covers(one, it))
			? sum + OWN.hidden
			: sum;
	}, 0);
	const near = Math.min(...faces.map(({ far }) => far), 20);
	const much = before ? (RIM.head * before.times) / before.high : 0;
	const looms = others
		.map(place)
		.reduce((sum, { far, aside, up, high, wide }) => {
			const out =
				far < 0.2 ||
				Math.abs(aside) > wide + RIM.head ||
				Math.abs(up) > high + RIM.head;
			return out ? sum : sum + Math.max(0, RIM.head / high - LOOMS.most);
		}, 0);
	return (
		unseen +
		PAST.costs * Math.max(0, much - PAST.most) +
		(before && !isSeen(before) ? PAST.gone : 0) +
		LOOMS.costs * looms +
		BLOCKS.costs *
			Math.max(0, blocked(seen, aspect, stands, near) - BLOCKS.most) +
		straysOf(others, own, aspect)(seen)
	);
}
