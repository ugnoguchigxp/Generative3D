/**
 * People who act: each is made of what is asked of them, and stands, walks, looks, speaks, picks things up and carries
 * them as the scene has it. One set of them shares its tailor and its pictures.
 */
import { Matrix4, Mesh, SkinnedMesh, type Material } from "three";
import { randomOf } from "../algorithms/random";
import { isDown, type Mood, type PersonNow } from "../play";
import type { PersonDrawn } from "../player";
import { ready } from "./ready";
import { acting } from "./act";
import { equipped } from "./ballgame-things";
import { blazing } from "./blazing";
import { bulkOf } from "./bulk";
import { builtOf, handsOn } from "./built";
import { large, largeBody } from "./giants";
import { facing, posterMood, shapes, weights } from "./faces";
import { underBy } from "./feeling";
import { nodsOff, sighs } from "./outbursts";
import { buries } from "./signs";
import {
	actor,
	type Asked,
	blinking,
	type Dressed,
	dresser,
	maker,
	type Model,
	pictures,
	relaxedLips,
	settled,
	sizeOf,
	skinOf,
	understood,
} from "../people";
import { eased } from "./turns";
import { onStage, wardrobe } from "./wearing";

/** How many people are kept in numbers: more than are ever cast in one work. */
const KEPT = 16;

/** Who is asked for, ready to act. */
export function castOf(asked: Readonly<Record<string, unknown>>) {
	const read = understood(asked) as Asked;
	const rawWear =
		asked.wear && typeof asked.wear === "object" && !Array.isArray(asked.wear)
			? (asked.wear as Record<string, unknown>)
			: undefined;
	const withDefaults: Asked =
		rawWear && !("slung" in rawWear)
			? { ...read, wear: { ...read.wear, slung: "none" } }
			: read;
	const person = settled(withDefaults);
	// Finish the unassigned features of a sculpted face. Keep the cast's
	// explicit settings, including zero, and the draws for hair and clothes.
	if (person.portrait && Object.values(person.face).some((v) => v !== 0)) {
		const next = randomOf(person.seed, 129);
		const variety = Math.min(1, person.variety * 3);
		const detail = () => (next() * 2 - 1) * variety;
		const woman = Math.max(0, -person.sex);
		const wide = 0.48 * detail();
		const { mouth } = person.kinds;
		// The small preset already shortens the mouth. Avoid compounding
		// that with another reduction, or pushing wide presets further out.
		const width =
			mouth === "small"
				? 0.46 * variety + 0.35 * wide
				: mouth === "wide" || mouth === "smiling"
					? wide
					: 1.25 * wide + 0.14 * variety;
		// Give the lips and the chin independent profiles, without narrowing
		// the smallest mouths or changing the draws for the upper face.
		// Keep the existing draws for portraits that already had a profile.
		const profile = randomOf(person.seed, woman > 0 ? 130 : 132);
		const lower = () => (profile() * 2 - 1) * variety;
		// Keep the same underlying build in another costume or at another
		// age. A broad cheek can sit on a narrow jaw and vice versa.
		const bone = randomOf(person.seed, 133);
		const shape = () => (bone() * 2 - 1) * variety;
		const cheek = shape();
		const jaw = shape();
		const projection = shape();
		// Separate the middle of the range without making thin lips
		// thinner at the extremes. Keep both draws independent of width.
		const fullness = () => {
			const v = detail();
			return v * (1 + 0.44 * woman * (1 - v * v));
		};
		person.face = {
			mouthWide: wide + woman * (width - wide),
			lipUpperFull: (0.78 + 0.28 * woman) * fullness(),
			lipLowerFull: (0.76 + 0.29 * woman) * fullness(),
			mouthCorner: (0.46 + 0.13 * woman) * detail(),
			chinWide: 0.52 * lower() + 0.16 * jaw,
			chinLong: 0.69 * lower(),
			chinOut: 0.53 * lower(),
			mouthUp: 0.55 * lower(),
			noseTipHeight: 0.43 * lower(),
			jawWide: 0.48 * lower() + 0.19 * jaw,
			jawCorner: 0.68 * jaw,
			cheekboneOut: 0.68 * cheek,
			cheekboneFront: 0.52 * shape(),
			cheekFull: 0.64 * shape() - 0.18 * cheek,
			noseTipOut: 0.39 * shape(),
			mouthOut: 0.34 * projection,
			lipBow: (0.2 + 0.16 * woman) * shape(),
			nostrils: 0.43 * shape(),
			eyeTilt: 0.38 * shape(),
			eyeDepth: 0.58 * shape(),
			cheekFullness: 0.54 * shape(),
			chinForward: 0.55 * shape() - 0.17 * projection,
			jawLong: 0.49 * shape(),
			taper: 0.36 * (cheek - jaw),
			noseRoot: 0.47 * shape(),
			eyeApart: 0.32 * shape(),
			// Vary the outline independently of eye spacing and jaw width.
			eyeHood: 0.52 * shape(),
			eyeLower: 0.47 * shape(),
			eyeOuterLift: 0.38 * shape(),
			...person.face,
		};
		person.look.browArch = read.look?.browArch ?? 0.46 * detail();
	}
	return ready.includes(person.pose)
		? person
		: { ...person, pose: ready[person.seed % ready.length]! };
}

/** The measurements of a person without drawing them. */
export function builtFor(model: Model) {
	const { rig, dress } = dresser(model);
	return (asked: Readonly<Record<string, unknown>>) =>
		builtOf(rig, dress(castOf(asked)));
}

/** How each moves of whom a script asks for, without anybody drawn. */
export function bodiesOf(model: Model) {
	const built = builtFor(model);
	return (asked: Readonly<Record<string, unknown>>) =>
		largeBody(built(asked).body, sizeOf(castOf(asked)));
}

/** How far the eyes are shut of whoever nods off, sighs with relief, has their hand over them, or has fallen flat or on their face, or sleeps: until they get up. (Over a chair they stay open: it is no more than a mishap.) */
const shutBy = (now: PersonNow) => Math.max(underBy(now.feels), shutFor(now));
const shutFor = ({ startle, sits, rises, gesture }: PersonNow) => {
	if (rises) return rises.was.sits ? 0 : 1 - eased(rises.since, 0.1, 0.6);
	if (gesture?.how === "doze") return nodsOff(gesture).sunk;
	if (gesture?.how === "relief") return sighs(gesture.since);
	if (gesture?.how === "face-palm") return buries(gesture);
	if (!startle || !isDown(startle.how) || startle.awake || sits) return 0;
	const { how, since, long } = startle;
	return how === "asleep"
		? eased(since, long - 1, long - 0.1)
		: eased(since, 0.6, 1.2);
};

export function createActors(model: Model) {
	const { rig, dress, shut } = dresser(model);
	const arts = pictures();
	const lids = blinking(8);
	const make = maker(model);
	const wardrobes = wardrobe(model, rig);
	/** Whoever has been asked for of late: how somebody moves is wanted each time that a work changes. */
	const known = new Map<string, ReturnType<typeof made>>();
	function made(asked: Readonly<Record<string, unknown>>, poster?: Mood) {
		const cast = castOf(asked);
		const person = poster ? relaxedLips(cast) : cast;
		if (poster) person.mood = posterMood(poster, person.mood);
		const dressed: Dressed = dress(person);
		/** The faces that they can make: made when they are first drawn, and so not in the middle of a performance. */
		let faces: Float32Array[] | undefined;
		return {
			person,
			dressed,
			built: builtOf(rig, dressed),
			faces: () => (faces ??= shapes(make, person, model)),
		};
	}
	function of(asked: Readonly<Record<string, unknown>>) {
		const key = JSON.stringify(asked);
		const one = known.get(key) ?? made(asked);
		known.delete(key);
		known.set(key, one);
		if (known.size > KEPT) known.delete(known.keys().next().value!);
		return one;
	}
	return {
		/** Reuse the dressed actor for footsteps, and let the editor prepare faces between frames. */
		built: (asked: Readonly<Record<string, unknown>>) => of(asked).built,
		prepareFace(asked: Readonly<Record<string, unknown>>) {
			of(asked).faces();
		},
		body(asked: Readonly<Record<string, unknown>>) {
			const { built, person } = of(asked);
			return largeBody(built.body, sizeOf(person));
		},
		/** `asked` is what a work says of one of its cast. */
		person(
			asked: Readonly<Record<string, unknown>>,
			poster?: Mood,
		): PersonDrawn {
			// A poster has a separate face. Its pose and gaze still follow the cue.
			const { person, dressed, built, faces } = poster
				? made(asked, poster)
				: of(asked);
			const one = actor(model, rig, arts);
			one.show(dressed, shut(person));
			const face = poster
				? one.blink
				: facing(one, person, dressed.made.at, faces());
			const wears = wardrobes(dressed);
			const act = acting(built, wears.of);
			const { skin, warmth, tint, hue } = person.look;
			const tone = skinOf(skin, warmth, tint, hue);
			const bulk = bulkOf(one.group, rig, dressed, tone);
			const held = new Matrix4();
			const { group } = one;
			handsOn.set(group, built.hands);
			group.add(wears.object);
			const blazes = blazing(group, built);
			const plays = equipped(group, person.wear.shoes === "studdedBoots");
			/** How they stand since they were last asked to. */
			let last: ReturnType<typeof act> | undefined;
			const drawn: PersonDrawn = {
				object: group,
				lit: one.lit,
				body: built.body,
				eyes: built.eyes,
				reach: built.reach,
				stature: built.stature,
				stand(now, second, around) {
					last = act(now, second, around);
					const { stance, root, holds } = last;
					root.decompose(group.position, group.quaternion, group.scale);
					one.stand(stance);
					wears.set(now.wears, around.prop, dressed.made.joints, stance);
					// Keep the eyes readable at the peak of a directed reverse.
					// A scripted eye closure still takes full precedence.
					const cue = last.lids === undefined ? undefined : now.listens;
					const attention = cue?.reaction
						? eased(cue.how, 0, 0.22) * (1 - eased(cue.how, 0.72, 1))
						: 0;
					face(
						Math.max(
							around.still
								? 0
								: (1 - attention) * lids(second + (person.seed % 13) * 0.61),
							last.lids ?? 0,
							shutBy(now),
						),
						weights(
							now,
							person.seed,
							cue,
							last.lids === undefined ? undefined : now.lingers,
						),
						now.gapes ? 0 : now.says?.mouth?.spread,
					);
					blazes(now, second);
					plays(last.plays);
					if (holds) held.copy(holds);
				},
				hands: (into) => into.copy(held),
				mouth() {
					if (!last) throw new RangeError("they do not stand yet");
					return last.bones.carried("head", built.lips).applyMatrix4(last.root);
				},
				fits: wears.fits,
				fitted(thing, bowed) {
					if (!last) throw new RangeError("they do not stand yet");
					return onStage(wears.of(thing), last, bowed);
				},
				...bulk,
				dispose() {
					// (What they have on is of materials that are the thing's.)
					wears.dispose();
					group.traverse((it) => {
						if (!(it instanceof Mesh)) return;
						if (it instanceof SkinnedMesh) it.skeleton.dispose();
						it.geometry.dispose();
						for (const m of [it.material].flat() as Material[]) m.dispose();
					});
				},
			};
			return large(drawn, sizeOf(person));
		},
	};
}
