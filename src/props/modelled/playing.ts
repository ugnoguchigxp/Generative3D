/**
 * What goes on with a thing by itself, as in a film of it: its parts go, turn, grow and come and go by the second. The
 * seconds count from when it comes open; those before that have what it did till then.
 */
import { Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from "three";
import type { V } from "../../algorithms/vector";

/** How a part is so many seconds after; what is not said is as it was at the one before. */
export type Key = {
	at: number;
	/** Metres from where it is in its file. */
	to?: V;
	/** Degrees that it is turned, with the clock as those see it who watch. */
	turn?: number;
	/** Degrees that it is turned about the upright, with the clock as seen from above; what sways does so within that. */
	spin?: number;
	/** Degrees that it is laid over about its width, its top toward those who watch: -90 lies on its back. */
	tip?: number;
	/** So many times as large as in its file, or so along each of its sides. */
	size?: number | V;
	/** Weight of its first shape key, if it has one. */
	morph?: number;
	seen?: boolean;
	/** How it comes to be so from the one before: slowly at first, slowly at last, both, or all at once; without it as fast all the way. */
	way?: "in" | "out" | "soft" | "jump";
};
export type Played = {
	/** A shaft to hold with both hands, from its butt to the end that pulls. */
	shaft?: { butt: V; head: V; diameter: number };
	/** What it turns about and grows from, as it lies in its file. */
	about?: V;
	/** It goes along with this other part. */
	with?: string;
	keys: readonly Key[];
	/** Besides, it goes a little larger and smaller, or to and fro by so many degrees, once in so many seconds; what is held is let go from the end of its way as the seconds begin, or so many seconds later (`from`). */
	breathes?: { every: number; by: number };
	sways?: { every: number; by: number; held?: boolean; from?: number };
};
/** By the names of its parts in its file; what is not among them stays as it is. */
export type Plays = Readonly<Record<string, Played>>;

export type Now = {
	to: V;
	turn: number;
	spin: number;
	/** Only of what is laid over at some time. */
	tip?: number;
	size: V;
	morph?: number;
	seen: boolean;
};
const WHOLE: Now = {
	to: [0, 0, 0],
	turn: 0,
	spin: 0,
	size: [1, 1, 1],
	seen: true,
};
const sized = (it: number | V): V =>
	typeof it === "number" ? [it, it, it] : it;
const eased = {
	in: (t: number) => t * t,
	out: (t: number) => t * (2 - t),
	soft: (t: number) => t * t * (3 - 2 * t),
};

/** How a part is after so many seconds. */
export function playedAt({ keys, breathes, sways }: Played, seconds: number) {
	let [was, is, since, till]: [Now, Now, number, Key | undefined] = [
		WHOLE,
		WHOLE,
		-Infinity,
		undefined,
	];
	for (const [i, key] of keys.entries()) {
		// (Before the first of them it is as that one has it.)
		if (i && key.at > seconds) {
			till = key;
			const { to = was.to, turn = was.turn, spin = was.spin } = key;
			const { size, seen = was.seen, tip = was.tip, morph = was.morph } = key;
			is = {
				to,
				turn,
				spin,
				size: size === undefined ? was.size : sized(size),
				seen,
				...(tip !== undefined && { tip }),
				...(morph !== undefined && { morph }),
			};
			break;
		}
		const { to = was.to, turn = was.turn, spin = was.spin } = key;
		const { size, seen = was.seen, tip = was.tip, morph = was.morph } = key;
		was = {
			to,
			turn,
			spin,
			size: size === undefined ? was.size : sized(size),
			seen,
			...(tip !== undefined && { tip }),
			...(morph !== undefined && { morph }),
		};
		since = key.at;
	}
	const now = { ...was };
	if (till && till.way !== "jump" && seconds > since) {
		const part = (seconds - since) / (till.at - since);
		const much = till.way ? eased[till.way](part) : part;
		const mixed = (a: V, b: V) =>
			a.map((it, k) => it + (b[k]! - it) * much) as unknown as V;
		now.to = mixed(was.to, is.to);
		now.size = mixed(was.size, is.size);
		now.turn = was.turn + (is.turn - was.turn) * much;
		now.spin = was.spin + (is.spin - was.spin) * much;
		if (is.tip !== undefined) {
			const before = was.tip ?? 0;
			now.tip = before + (is.tip - before) * much;
		}
		if (is.morph !== undefined) {
			const before = was.morph ?? 0;
			now.morph = before + (is.morph - before) * much;
		}
	}
	const wave = ({
		every,
		by,
		held,
		from = 0,
	}: NonNullable<Played["sways"]>) => {
		if (held && seconds <= from) return by;
		if (!Number.isFinite(seconds)) return 0;
		const part = (2 * Math.PI * (seconds - from)) / every;
		return by * (held ? Math.cos(part) : Math.sin(part));
	};
	if (breathes) {
		const much = 1 + wave(breathes);
		now.size = now.size.map((it) => it * much) as unknown as V;
	}
	if (sways) now.turn += wave(sways);
	return now;
}

/** Whether there is ever anything to be seen of a part: what is not need not be made. */
export const everSeen = ({ keys }: Played) =>
	keys.some(({ seen }) => seen !== false);
/** Whether a part is there from first to last just as it is in its file. */
export const staysPut = ({ keys, breathes, sways, with: along }: Played) =>
	!breathes &&
	!sways &&
	along === undefined &&
	keys.length === 1 &&
	Object.keys(keys[0]!).every((it) => it === "at");

/** While a part is not seen, where it is with all that is in it is not worked out. */
class Part extends Group {
	override updateMatrixWorld(force?: boolean) {
		if (this.visible) super.updateMatrixWorld(force);
		else this.matrixWorldNeedsUpdate = true;
	}
}

export type Playing = {
	object: Group;
	/** Where what is of this part is to be drawn, if that moves. */
	groups: ReadonlyMap<string, Group>;
	set(seconds: number, force?: boolean): void;
	/** Where a place of a part is now, from the middle of the whole. */
	placed(part: string, at: Vector3): Vector3;
};
/** `middle`: where the middle of the whole is in its file. */
export function playing(plays: Plays, middle: V): Playing {
	const object = new Group();
	const groups = new Map(
		Object.keys(plays).map((name) => {
			const group = new Part();
			group.matrixAutoUpdate = false;
			return [name, group];
		}),
	);
	for (const [name, { with: along }] of Object.entries(plays))
		(along === undefined ? object : groups.get(along)!).add(groups.get(name)!);
	let last = Number.NaN;
	return {
		object,
		groups,
		placed(part, at) {
			const out = at.clone().applyMatrix4(groups.get(part)!.matrix);
			const { with: along } = plays[part]!;
			if (along !== undefined) return this.placed(along, out);
			return out.applyQuaternion(object.quaternion);
		},
		set(seconds, force = false) {
			if (seconds === last && !force) return;
			last = seconds;
			for (const [name, part] of Object.entries(plays)) {
				const group = groups.get(name)!;
				const {
					to,
					turn,
					spin,
					tip = 0,
					size,
					seen,
					morph,
				} = playedAt(part, seconds);
				// (What is as small as nothing is not drawn.)
				group.visible = seen && size.every((it) => it > 0.001);
				const about = (part.about ?? middle).map(
					(it, k) => it - middle[k]!,
				) as unknown as V;
				group.matrix
					.compose(
						new Vector3(...about).add(new Vector3(...to)),
						new Quaternion().setFromEuler(
							new Euler(
								(tip * Math.PI) / 180,
								(-spin * Math.PI) / 180,
								(-turn * Math.PI) / 180,
								"YXZ",
							),
						),
						new Vector3(...size),
					)
					.multiply(
						new Matrix4().makeTranslation(-about[0], -about[1], -about[2]),
					);
				group.matrixWorldNeedsUpdate = true;
				if (morph !== undefined)
					for (const child of group.children) {
						if (child instanceof Part) continue;
						child.traverse((it) => {
							if (it instanceof Mesh && it.morphTargetInfluences?.length)
								it.morphTargetInfluences[0] = morph;
						});
					}
			}
		},
	};
}
