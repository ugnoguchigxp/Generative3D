/**
 * What a face says, and how a mouth goes while somebody speaks. The makers of people shape a face for a mood; here each
 * is made once for somebody, and the difference to their own face is laid over it as far as the scene says, with what is
 * painted on it going the same way.
 */
import { BufferAttribute, type Mesh, type Object3D } from "three";
import { gently } from "../algorithms/vector";
import type { Mood, PersonNow } from "../play";
import { chewing } from "./chores";
import { expressionTime, manner, painedBy, smileSide } from "./feeling";
import type { actor, maker, Model, Person } from "../people";
import { startled } from "./startling";
import { eased } from "./turns";

/** The moods beside calm, which is somebody's own, as the makers of faces count them. */
const moods = [
	"glad",
	"laughing",
	"surprised",
	"angry",
	"troubled",
	"smirk",
	"sad",
	"relieved",
	"grave",
	"pained",
	"under",
] as const;
const made: Record<(typeof moods)[number], Person["mood"]> = {
	glad: { smile: 0.75 },
	// (Laughing all out, the eyes are shut and their lines gone: from afar there is nobody there.)
	laughing: { laugh: 0.66, squint: 0.3 },
	// (No laugh with its corners held down, which is a crooked mouth: it opens as for an “ah”.)
	surprised: { browsUp: 0.95, ah: 0.62, oh: 0.25 },
	// (A mouth pressed together. With its corners any lower, whoever has thin brows would look sad.)
	angry: { browsDown: 1.45, squint: 0.5, smile: -0.5, pout: 0.35 },
	// Take the lift out of the mouth corners even on a face with a natural smile.
	troubled: { browsDown: -0.94, smile: -0.43, pout: 0.25, squint: 0.18 },
	smirk: { squint: 0.4, browsDown: 0.15 },
	// (Brows that are drawn up in the middle open the eyes, too: these are heavy.)
	sad: { browsDown: -1.4, smile: -1.03, pout: 0.42, squint: 0.62 },
	// Understanding borrows this expression. The full closing of the
	// eyes during a sigh is already driven by the relief gesture.
	relieved: { smile: 0.7, squint: 0.62, browsUp: 0.5 },
	// (Firm rather than sad: whose mouth goes down by itself would have a hook of it.)
	grave: { browsDown: -0.15, smile: -0.4, pout: 0.2, squint: 0.15 },
	// (Only who laughs has an open mouth: here it is wide open, its corners are held down, and the lids shut.)
	pained: { laugh: 1.4, smile: -2.3, browsDown: 0.9, squint: 1.05, pout: 1.1 },
	// (Asleep, nobody smiles: what holds the corners of a mouth up has let go.)
	under: { smile: -0.6, pout: 0.12 },
};
/** What only the left side of a face does as well, for no maker of faces knows one side alone; and what only the right one does. */
const aside: Partial<
	Record<(typeof moods)[number], readonly [Person["mood"], Person["mood"]]>
> = {
	troubled: [{ browsUp: 0.56 }, { squint: 0.24 }],
	smirk: [{ smile: 1.65 }, { browsUp: 0.85, browsDown: -0.15 }],
};
/** Metres to either side of the middle of a face over which the one side goes over into the other. */
const SEAM = 0.012;
/** Which of these a face makes for what it is told to say: eyes that blaze are in an angry one. */
const faceFor = (mood: Mood) =>
	moods.indexOf(
		(mood === "blazing"
			? "angry"
			: mood === "smitten"
				? "glad"
				: mood) as (typeof moods)[number],
	);

/** The title holds a single expression, including when the person's
 * own resting face is a laugh. Close the jaw before shaping the head. */
export function posterMood(mood: Mood, own: Person["mood"]): Person["mood"] {
	const name = moods[faceFor(mood)];
	const expression = name ? made[name] : own;
	const { laugh = 0, smile = 0 } = expression;
	return {
		...expression,
		ah: 0,
		oh: 0,
		pout: 0,
		laugh: 0,
		smile: Math.max(-0.8, Math.min(0.9, smile + laugh)),
	};
}

/** The face that goes with what somebody does. */
const SHOWS: Partial<Record<string, (typeof moods)[number]>> = {
	laugh: "laughing",
	weep: "sad",
	relief: "relieved",
	search: "troubled",
	// (Brows that go up would draw shut lids open.)
	writhe: "angry",
	"face-palm": "troubled",
	"square-up": "angry",
	punch: "angry",
	kick: "angry",
	ready: "angry",
	slash: "angry",
	parry: "angry",
};
/** An open mouth, which is no smile, and one drawn together, which is round: speaking goes between them, and to neither word. */
const mouths: Person["mood"][] = [{ ah: 1 }, { oh: 1, pout: 0.09 }];
/** So many times as far as for a word it is open for a tool. */
const GAPES = 1.9;
/** To bite, a mouth is only so far open as for an “ah”. */
const WIDER = 0.62;

/** How much of each mood a face has, and after them of each of the two mouths. */
export function weights(
	{
		feels,
		says,
		startle,
		use,
		gesture,
		gapes = 0,
	}: Pick<
		PersonNow,
		"feels" | "says" | "startle" | "use" | "gesture" | "gapes"
	>,
	seed: number,
	listens?: PersonNow["listens"],
	lingers?: PersonNow["lingers"],
): number[] {
	const out = moods.map(() => 0);
	if (feels) {
		const how = gently(expressionTime(feels, seed));
		const [before, mood] = [feels.before, feels.mood].map(faceFor) as [
			number,
			number,
		];
		if (before >= 0) out[before]! += 1 - how;
		if (mood >= 0) out[mood]! += how;
	}
	// The listening pose crosses into a quieter version of the same face.
	// Keep speech shapes independent, even on the first syllable of a reply.
	const cue = listens ?? lingers;
	if (cue?.reaction && !gapes && !startle && !use) {
		const { reaction } = cue;
		const active =
			listens && !says && !gesture
				? eased(listens.how, 0.04, 0.35) * (1 - eased(listens.how, 0.62, 1))
				: 0;
		const trace = (lingers?.amount ?? 0) * 0.39;
		const amount = active + (1 - active) * trace;
		const mix = (first: Mood, second: Mood, a: number, b: number) => {
			for (const [i, w] of out.entries()) out[i] = w * (1 - amount * (a + b));
			out[faceFor(first)]! += amount * a;
			out[faceFor(second)]! += amount * b;
		};
		// With doubt only one brow rises. Cancel the inward lift of
		// bewilderment, keeping its asymmetry and a firmer mouth.
		const reserve = manner(seed).reserve;
		if (reaction === "doubt")
			mix("troubled", "angry", 0.54 - 0.09 * reserve, 0.32);
		if (reaction === "wary") mix("angry", "grave", 0.55 - 0.11 * reserve, 0.28);
		if (reaction === "understand")
			mix("relieved", "glad", 0.29 - 0.035 * reserve, 0.09);
	}
	// (What they do shows in their face, but for what that is told to say.)
	const left = 1 - out.reduce((sum, it) => sum + it, 0);
	const does = gesture ?? use;
	const shows = does && SHOWS[does.how];
	if (startle)
		out[moods.indexOf("surprised")]! += startled(startle).face * left;
	else if (shows)
		out[moods.indexOf(shows)]! +=
			left *
			eased(does.since, 0, 0.45) *
			(1 - eased(does.since, does.long - 0.5, does.long));
	// (Whoever cries out in pain has their mouth open by that: the one goes over into the other.)
	const pained = feels?.mood === "pained";
	if (gapes) return [...out, WIDER * GAPES * gapes * (1 - painedBy(feels)), 0];
	if (!says) {
		const [opens, chews] = use?.how === "eat" ? chewing(use) : [0, 0];
		return [...out, WIDER * opens, chews];
	}
	if (pained) return [...out, 0, 0];
	const { since: t, long, strength } = says;
	if (strength !== undefined && says.mouth)
		return [...out, strength * says.mouth.ah, strength * says.mouth.oh];
	const own = (seed % 19) * 0.73;
	const round = 0.5 + 0.3 * Math.sin(2 * Math.PI * 1.9 * t + own);
	if (strength !== undefined) {
		// The recording sets the opening. Keep some rounding, particularly on softer sounds.
		const oh = strength * (1 - strength) * round;
		return [...out, strength - oh, oh];
	}
	const talks = gently(t / 0.1) * (1 - gently((t - (long - 0.2)) / 0.18)) || 0;
	// About as many openings as syllables, none quite like the one before.
	const open =
		0.5 -
		0.5 *
			Math.cos(
				2 * Math.PI * 4.1 * t + 1.3 * Math.sin(2 * Math.PI * 1.3 * t + own),
			);
	const wide = 0.7 + 0.3 * Math.sin(2 * Math.PI * 0.9 * t + 2 * own);
	return [...out, talks * open * wide, talks * (1 - open) * round];
}

/** Metres up on the model between which a forehead comes to be behind hair. */
const FOREHEAD = [1.634, 1.656] as const;
/** Keeps what is over the brows from coming out through a fringe: it goes up, down and in as before, but not outward. */
function behindHair(
	{ at: rest, head }: Model,
	own: Float32Array,
	by: Float32Array,
) {
	const [from, to] = FOREHEAD;
	const over = Array.from({ length: head }, (_, v) => v * 3).filter(
		(i) => rest[i + 1]! > from,
	);
	const middle = (k: number) =>
		over.reduce((sum, i) => sum + own[i + k]!, 0) / over.length;
	const [x, z] = [middle(0), middle(2)];
	const out = by.slice();
	for (const i of over) {
		const [aside, ahead] = [own[i]! - x, own[i + 2]! - z];
		const far =
			(aside * by[i]! + ahead * by[i + 2]!) / (aside ** 2 + ahead ** 2);
		if (!(far > 0)) continue;
		const part = far * gently((rest[i + 1]! - from) / (to - from));
		out[i]! -= part * aside;
		out[i + 2]! -= part * ahead;
	}
	return out;
}

/**
 * How far every corner of a face goes from their own for each of the moods and the two mouths: the moods from their
 * own face, the mouths from one that says nothing, so that a mouth moves and nothing else does.
 */
export function shapes(
	make: ReturnType<typeof maker>,
	person: Person,
	model: Model,
) {
	const of = (mood: Person["mood"]) => make({ ...person, mood }).at;
	const own = of(person.mood);
	const still = of({});
	const from = (at: Float32Array, base: Float32Array) =>
		at.map((it, i) => it - base[i]!);
	/** That much of a face more on its one side, and that much on the other. */
	const sided = (name: (typeof moods)[number], all: Float32Array) => {
		const more = aside[name]?.map((mood) => from(of(mood), still));
		if (!more) return all;
		const [left, right] = more as [Float32Array, Float32Array];
		return all.map((it, i) => {
			const part = gently(
				((smileSide(person.seed) * still[i - (i % 3)]!) / SEAM + 1) / 2,
			);
			return it + part * left[i]! + (1 - part) * right[i]!;
		});
	};
	return [
		...moods.map((name) => {
			const by = sided(name, from(of(made[name]), own));
			return behindHair(model, own, by);
		}),
		...mouths.map((mouth) => from(of(mouth), still)),
	];
}

/**
 * How much of a blink is left to do in such a face: laughing they are partly shut by it, and in pain all the way. (Lids
 * that went there twice would end under the cheeks, and the lines of the eyes with them.)
 */
export const blinksIn = (
	much: readonly number[],
	/** What `opened` says of whose face it is. */
	opens: readonly number[] = [],
) =>
	Math.max(
		0,
		1 +
			opens.reduce((sum, more, i) => sum + more * (much[i] ?? 0), 0) -
			0.6 * (much[moods.indexOf("laughing")] ?? 0) -
			(much[moods.indexOf("pained")] ?? 0),
	);

/**
 * How much more than a blink it takes in each of the moods to shut the eyes of somebody whose own face laughs: that has
 * them half shut, `blink` goes on from there, and any other mood opens them first. `differ` is what `shapes` made.
 */
export function opened(
	{ mood }: Pick<Person, "mood">,
	blink: ArrayLike<number>,
	differ: readonly Float32Array[],
) {
	if (!mood.laugh) return [];
	const heights = Array.from({ length: blink.length / 3 }, (_, v) => v * 3 + 1);
	const most = heights.reduce((low, i) => Math.min(low, blink[i]!), 0);
	// (The lids are what goes furthest down in a blink.)
	const lids = heights.filter((i) => blink[i]! < 0.6 * most);
	const down = (by: ArrayLike<number>) =>
		lids.reduce((sum, i) => sum - by[i]!, 0);
	const all = down(blink);
	return moods.map((_, k) => Math.max(0, -down(differ[k]!) / all));
}

type Actor = ReturnType<typeof actor>;
type Numbers = { toArray(): number[]; fromArray(all: number[]): unknown };
/** All numbers of what the painting goes by, uniform by uniform. */
function read(uniforms: Record<string, { value: unknown }>) {
	const out = new Map<string, number[]>();
	for (const [name, { value }] of Object.entries(uniforms)) {
		if (typeof value === "number") out.set(name, [value]);
		else if (Array.isArray(value))
			out.set(
				name,
				value.flatMap((it: Numbers) => it.toArray()),
			);
		else if (value && "toArray" in (value as object))
			out.set(name, (value as Numbers).toArray());
	}
	return out;
}
function write(uniform: { value: unknown }, numbers: number[]) {
	const { value } = uniform;
	if (typeof value === "number") uniform.value = numbers[0];
	else if (Array.isArray(value)) {
		const each = numbers.length / value.length;
		for (const [i, it] of (value as Numbers[]).entries())
			it.fromArray(numbers.slice(i * each, (i + 1) * each));
	} else (value as Numbers).fromArray(numbers);
}

/**
 * The lines of the face, as the makers paint them for each mood, and in between. `at` are the corners that their own
 * face has: what is painted sticks to the skin, and goes where that goes. Only the line of the lashes (`rim`) stays at
 * the edge of the lids, wherever `differ`, what `shapes` made, has them go.
 */
function painting(
	one: Actor,
	person: Person,
	at: Float32Array,
	differ: readonly Float32Array[],
) {
	const { uniforms } = one.paints.flat.skin;
	const worn = (mood: Person["mood"], by?: Float32Array) => {
		const lids = by && at.map((it, i) => it + by[i]!);
		one.paints.wear({ ...person, mood }, at, undefined, lids);
		return read(uniforms);
	};
	const faces = moods.map((name, i) => worn(made[name], differ[i]));
	const still = worn({});
	const talk = mouths.map((it, i) => worn(it, differ[moods.length + i]));
	// (Last their own, so that it is painted so until something else is said.)
	const own = worn(person.mood);
	const changing = [...own.keys()].filter((key) =>
		[...faces, ...talk, still].some((it) =>
			it.get(key)!.some((n, i) => n !== own.get(key)![i]),
		),
	);
	return (much: readonly number[], spread: number) => {
		const said = (much[moods.length] ?? 0) + (much[moods.length + 1] ?? 0);
		for (const key of changing) {
			// Let the jaw take over from the smile as soon as the syllable starts.
			if (key === "speaks") {
				const open = moods.reduce(
					(sum, _, i) => sum + (much[i] ?? 0) * faces[i]!.get(key)![0]!,
					said,
				);
				write(uniforms[key]!, [Math.min(1, 4 * open)]);
				continue;
			}
			const base = own.get(key)!;
			const out = [...base];
			for (const [i, face] of faces.entries())
				if (much[i])
					for (const [k, n] of face.get(key)!.entries())
						out[k]! += much[i]! * (n - base[k]!);
			// The strokes around the eyes and cheeks follow the mood alone.
			for (const [i, mouth] of talk.entries()) {
				if (key === "lines") break;
				const part = much[moods.length + i] ?? 0;
				const to = mouth.get(key)!;
				if (!part || to.every((n, k) => n === still.get(key)![k])) continue;
				for (const [k, n] of to.entries()) {
					// (Lids go as far from where a mood has them as they would from a still face.)
					out[k]! +=
						part * (n - (key === "rim" ? still.get(key)![k]! : out[k]!));
				}
			}
			if (key === "mouth") {
				// A rounded vowel can coincide with an already pursed expression.
				// Limit their combined pull relative to this person's resting mouth.
				const width = out[0]! * (1 + said * spread);
				out[0] = width + 0.32 * Math.max(0, base[0]! - width);
			}
			write(uniforms[key]!, out);
		}
	};
}

/**
 * Has somebody who is shown make faces: what `shapes` made of them is laid over theirs. Says what sets the face, with
 * the eyes so far shut, at every picture.
 */
export function facing(
	one: Actor,
	person: Person,
	at: Float32Array,
	differ: readonly Float32Array[],
) {
	const meshes: Mesh[] = [];
	one.group.traverse((it: Object3D) => {
		const { geometry } = it as Mesh;
		if (geometry?.morphAttributes.position) meshes.push(it as Mesh);
	});
	const added = differ.map((it) => new BufferAttribute(it, 3));
	const shared = new Set(meshes.map(({ geometry }) => geometry));
	const [first] = shared;
	const blinks = first?.morphAttributes.position![0];
	const opens = blinks ? opened(person, blinks.array, differ) : [];
	for (const geometry of shared) {
		geometry.morphAttributes.position!.push(...added);
		// (What is kept of its shapes on the graphics card is made anew.)
		geometry.dispose();
	}
	// The eyes' own balls do not shut.
	const lidded = new Set(
		meshes.filter(({ material }) => material !== one.paints.eye),
	);
	const paint = painting(one, person, at, differ);
	return (blink: number, much: readonly number[], spread = 0) => {
		const shut = blink * blinksIn(much, opens);
		one.blink(shut);
		for (const mesh of meshes)
			mesh.morphTargetInfluences = [lidded.has(mesh) ? shut : 0, ...much];
		paint(much, spread);
		one.articulate(differ, much);
	};
}
