/**
 * What is heard of a work, and when. All of it is read off the timetables, so that a sound stays with what makes it
 * when somebody takes longer to say something: no second is written down anywhere.
 */
import { knocksIn, type Step, type Timetable, treadsOf } from "../play";
import { afloatAt } from "../play/weightless";
import { reading, type Span, type Timing, VOICE_REST } from "../play/timetable";
import type { Tread } from "./drawn";

/** `data` is an MP3 file in base64. One that `loops` ends as it begins. */
export type Clip = {
	data: string;
	seconds: number;
	loops?: true;
	/** The music is silent as long as this is heard. */
	alone?: true;
};
export type Track = {
	clips: Readonly<Record<string, Clip>>;
	/**
	 * Who says what; nobody, if it is told. With an `event`, it is meant for that alone. Here and below, `loud` is by how
	 * many decibels something is louder than its clip is by itself.
	 */
	voices: readonly {
		event?: string;
		who?: string;
		text: string;
		clip: string;
		loud?: number;
	}[];
	/** What goes on all the time in a scene, and the pieces of music of which one is played. */
	scenes: Readonly<
		Record<
			string,
			{
				around: readonly string[];
				music: readonly string[];
				/** By the names of the clips. */
				loud?: Readonly<Record<string, number>>;
			}
		>
	>;
	/**
	 * What is heard when something is done: when hands are on a thing or leave it, it begins to open, or a spell leaves the hand, and with all else
	 * when it begins; or so many seconds after that. `nth`: which of the event's own sounds it is.
	 */
	deeds: readonly {
		event: string;
		clip: string;
		after?: number;
		loud?: number;
		nth?: number;
		whole?: true;
	}[];
	/** Feet on each stage, and in water. */
	steps: Readonly<Record<string, readonly string[]>>;
	wet: readonly string[];
	/** The feet of whatever is alive and no person, as a horse, wherever it is. */
	hoofs?: readonly string[];
	/** Knuckles on a table. */
	knocks?: readonly string[];
	/** Seconds at the beginning in which nobody is heard yet; three if it is not said. */
	prelude?: number;
	/** The music under the last picture, as long as that stands still and until it is dark. Without it, that of the last scene goes on. */
	closing?: string;
};
export type Cue = {
	clip: string;
	kind: "voice" | "effect" | "music";
	/** The scene a voice belongs to, even when it is rescheduled during playback. */
	scene?: string;
	/** Seconds of the work. What is no loop may be over before `to`. */
	from: number;
	to: number;
	/** It comes and goes softly. */
	soft?: true;
	/** Seconds in which it goes, if it takes longer over that: with the picture, as a work ends. */
	fades?: number;
	/** Which of the pieces of music it is. */
	piece?: number;
	/** Decibels by which it is louder than its clip is by itself. */
	loud?: number;
	/** The event that it belongs to, and which of that event's sounds it is. */
	event?: string;
	nth?: number;
	/** Keep the attack when starting playback at the cue's boundary. */
	whole?: true;
};
/** A foot that comes down, and whether in water; `stood`: it was there before anybody went, and nothing is heard of it. */
type Fall = Tread & { wet: boolean; stood?: true };
/** When somebody's feet come down on a way, and where. */
export type Feet = (
	table: Timetable,
	who: string,
	way: readonly Step[],
) => Fall[];

/** Seconds at the beginning in which one hears only where one is, and the music. */
const PRELUDE = 3;
export const saidBy = (
	track: Pick<Track, "voices">,
	text: string,
	who?: string,
	event?: string,
) =>
	track.voices.find((it) => it.event !== undefined && it.event === event) ??
	track.voices.find(
		(it) => it.event === undefined && it.text === text && it.who === who,
	);

/** What a work's timetables go by when it is heard. A text without a voice takes as long as one reads it. */
export const timingOf = (
	track: Pick<Track, "clips" | "voices" | "prelude">,
): Required<Pick<Timing, "saying" | "prelude">> => ({
	saying(text, who, event) {
		const voice = saidBy(track, text, who, event);
		return voice
			? track.clips[voice.clip]!.seconds + VOICE_REST
			: reading(text);
	},
	prelude: track.prelude ?? PRELUDE,
});

/** The contact or movement a short sound follows, even while its recording is still being made. */
export function actionSoundAt(table: Timetable, event: string) {
	const spell = table.casts.find((it) => it.event === event);
	if (spell) return spell.leaves;
	const own = table.events.find(({ id }) => id === event);
	if (!own) return undefined;
	const its = (it: Span) => it.from >= own.from && it.to === own.to;
	const has = [...table.people.values()]
		.flatMap(({ moves }) => moves)
		.find((it) => "has" in it && its(it));
	return (
		(has && "has" in has ? has.has : undefined) ??
		[...table.opens.values()].find(its)?.from ??
		own.from
	);
}

export function cuesOf(
	tables: readonly Timetable[],
	track: Track,
	/** (Where they come down is nothing to be heard.) */
	feet: (
		...asked: Parameters<Feet>
	) => Pick<Fall, "second" | "wet" | "stood">[],
): Cue[] {
	const cues: Cue[] = [];
	/** What went on in the scene before goes on without a break. */
	function through(
		table: Timetable,
		cue: Pick<Cue, "clip" | "kind" | "piece" | "loud">,
	) {
		const { from, to, ends } = table;
		const fades = ends && to > ends.dark ? { fades: to - ends.dark } : {};
		const before = cues.find(
			(it) =>
				it.soft &&
				it.clip === cue.clip &&
				it.to === from &&
				it.loud === cue.loud,
		);
		if (before) Object.assign(before, { to, ...fades });
		else cues.push({ ...cue, from, to, soft: true, ...fades });
	}
	const once = (
		clip: string,
		kind: Cue["kind"],
		from: number,
		own?: Pick<Cue, "loud" | "event" | "nth" | "scene" | "piece" | "whole">,
	) =>
		cues.push({
			clip,
			kind,
			from,
			to: from + track.clips[clip]!.seconds,
			...own,
		});

	for (const table of tables) {
		const { around, music, loud } = track.scenes[table.scene] ?? {
			around: [],
			music: [],
		};
		const louder = (clip: string) => {
			const by = loud?.[clip];
			return by ? { loud: by } : {};
		};
		for (const clip of around)
			through(table, { clip, kind: "effect", ...louder(clip) });
		const { ends } = table;
		const closing = ends && track.closing;
		for (const [piece, clip] of music.entries()) {
			// (The piece of a title has a beginning and an end of its own: come to softly, its first note would be lost.)
			const long = table.to - table.from;
			if (table.title && track.clips[clip]!.seconds < long + 0.1) {
				once(clip, "music", table.from, { piece, ...louder(clip) });
				continue;
			}
			through(closing ? { ...table, to: ends.still, ends: undefined } : table, {
				clip,
				kind: "music",
				piece,
				...louder(clip),
			});
		}
		// (Whichever piece one has chosen: `Cue.piece`.)
		if (closing)
			for (const piece of music.length ? music.keys() : [0])
				cues.push({
					clip: closing,
					kind: "music",
					from: ends.still,
					to: table.to,
					fades: table.to - ends.dark,
					piece,
				});
		for (const { from, who, as, text, event } of table.words) {
			const voice = saidBy(track, text, who ?? as, event);
			if (!voice) continue;
			const { clip, loud } = voice;
			once(clip, "voice", from, {
				event,
				scene: table.scene,
				...(loud && { loud }),
			});
		}
		const moves = [...table.people.values()].flatMap(({ moves }) => moves);
		for (const { event, clip, after = 0, loud, nth, whole } of track.deeds) {
			const when = actionSoundAt(table, event);
			if (when !== undefined)
				once(clip, "effect", when + after, {
					event,
					...(loud && { loud }),
					...(nth !== undefined && { nth }),
					...(whole && { whole }),
				});
		}
		const dry = track.steps[table.stage] ?? [];
		for (const [who, own] of table.people)
			for (const move of own.moves) {
				if (move.act !== "walk" || move.rides !== undefined) continue;
				// (Whoever floats turns without a floor under them.)
				const falls = feet(table, who, move.steps).filter(
					({ stood, second }) => !stood && !afloatAt(own, second),
				);
				for (const [i, { second, wet }] of falls.entries()) {
					const clips = wet ? track.wet : dry;
					if (clips.length) once(clips[i % clips.length]!, "effect", second);
				}
			}
		const { hoofs = [], knocks = [] } = track;
		if (knocks.length)
			for (const move of moves)
				if (move.act === "gesture" && move.how === "rap")
					for (const [i, second] of knocksIn(move.to - move.from).entries())
						once(knocks[i % knocks.length]!, "effect", move.from + second);
		if (hoofs.length)
			for (const life of table.lives.values())
				for (const [i, second] of treadsOf(life).entries())
					once(hoofs[i % hoofs.length]!, "effect", second);
	}
	return cues.toSorted((a, b) => a.from - b.from);
}
