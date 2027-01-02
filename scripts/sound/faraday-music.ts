/**
 * BGM と、針や線の動く合図。六つの音が、輪になって回る。はじめは途中で止まり、磁石を立てた所で、はじめて一周する。止まった針の所では輪が消え、
 * 磁石が動くと、もう一度回りだす。
 * bun scripts/sound/faraday-music.ts <csound-studio> <output folder> [part or cue ...]
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { music, once } from "./kinds";

/** `round`: how much of the circle is there: all of it, half of it (it stops and waits), or none. */
type Movement = {
	title: string;
	seconds: number;
	/** Of the slow beats, two to a bar; six quick notes go to a bar. */
	bpm: number;
	lead: string;
	reply: string;
	round: "all" | "half" | "none";
	/** Which plays the circle. */
	turns: string;
	/** The steps on which the bars stand. */
	roots: readonly number[];
	line: number;
	/** From D up, and whether it is dark. */
	key?: number;
	minor?: boolean;
	/** From this second on all of the circle is there. */
	opens?: number;
	/** Nothing is heard but what is seen. */
	hush?: readonly (readonly [number, number])[];
};
const movements: Record<string, Movement> = {
	desk: {
		title: "机の上",
		seconds: 43,
		bpm: 62,
		lead: "clarinet",
		reply: "cello",
		round: "half",
		turns: "harp",
		roots: [0, 3, 1, 4],
		line: 0,
		opens: 14,
	},
	bread: {
		title: "かたまり一つ",
		seconds: 25,
		bpm: 50,
		lead: "cello",
		reply: "clarinet",
		round: "none",
		turns: "piano",
		roots: [0, -2, 1, 0],
		line: 2,
		minor: true,
	},
	bindery: {
		title: "とじる紙",
		seconds: 43,
		bpm: 66,
		lead: "oboe",
		reply: "nylon-guitar",
		round: "half",
		turns: "pizzicato",
		roots: [0, 2, 3, 1],
		line: 1,
	},
	parcel: {
		title: "送った本",
		seconds: 61,
		bpm: 58,
		lead: "clarinet",
		reply: "oboe",
		round: "half",
		turns: "piano",
		roots: [0, 3, -2, 1, 4, 0],
		line: 3,
		key: 3,
	},
	sideways: {
		title: "横を向く針",
		seconds: 95,
		bpm: 60,
		lead: "vibraphone",
		reply: "clarinet",
		round: "half",
		turns: "harp",
		roots: [0, 1, -2, 3, 0, 4],
		line: 1,
		minor: true,
	},
	asked: {
		title: "たのまれた仕事",
		seconds: 26,
		bpm: 60,
		lead: "cello",
		reply: "oboe",
		round: "half",
		turns: "nylon-guitar",
		roots: [0, 1, 3, 4],
		line: 3,
		key: 2,
	},
	ring: {
		title: "まるい絵",
		seconds: 106,
		opens: 72,
		bpm: 58,
		lead: "oboe",
		reply: "cello",
		round: "half",
		turns: "piano",
		roots: [0, 3, 1, -2, 4, 2],
		line: 0,
		key: 2,
	},
	dance: {
		title: "ぐるぐる",
		seconds: 52,
		bpm: 80,
		lead: "flute",
		reply: "clarinet",
		round: "all",
		turns: "harp",
		roots: [0, 3, 1, 4, 0, 2],
		line: 0,
		key: 2,
	},
	homework: {
		title: "自分への宿題",
		seconds: 94,
		bpm: 48,
		lead: "cello",
		reply: "clarinet",
		round: "none",
		turns: "piano",
		roots: [0, -2, 1, -1, 0],
		line: 2,
		minor: true,
	},
	pulse: {
		title: "ぴくっ",
		seconds: 89,
		bpm: 64,
		lead: "pizzicato",
		reply: "bassoon",
		round: "half",
		turns: "vibraphone",
		roots: [0, 1, 0, -2],
		line: 3,
		minor: true,
	},
	fish: {
		title: "大きな魚",
		seconds: 55,
		bpm: 72,
		lead: "clarinet",
		reply: "french-horn",
		round: "half",
		turns: "harp",
		roots: [0, 3, 1, 4],
		line: 1,
	},
	wheel: {
		title: "行き止まりの無い道",
		seconds: 66,
		bpm: 76,
		lead: "french-horn",
		reply: "oboe",
		round: "all",
		turns: "piano",
		roots: [0, 3, 1, 4, 2, 0],
		line: 3,
		key: 2,
	},
	lines: {
		title: "見えない線",
		seconds: 59,
		bpm: 54,
		lead: "flute",
		reply: "cello",
		round: "none",
		turns: "celesta",
		roots: [0, -2, 3, 1],
		line: 2,
	},
	crossing: {
		title: "線を、横切る",
		seconds: 91,
		bpm: 66,
		lead: "oboe",
		reply: "clarinet",
		round: "half",
		turns: "harp",
		roots: [0, 1, 3, 4],
		line: 0,
		key: 2,
	},
	signs: {
		title: "絵が、式になる",
		seconds: 51,
		bpm: 60,
		lead: "clarinet",
		reply: "violin",
		round: "half",
		turns: "piano",
		roots: [0, 3, -2, 1, 4],
		line: 1,
		key: 3,
	},
	paper: {
		title: "まず、絵にしてみよう",
		seconds: 60,
		bpm: 62,
		lead: "clarinet",
		reply: "cello",
		round: "all",
		turns: "harp",
		roots: [0, 3, 1, 4, 2, 0],
		line: 0,
	},
};

export const musicOf = Object.fromEntries(
	Object.entries(movements).map(([id, m]) => [
		`music-${id}`,
		{
			...music(
				`BGM「${m.title}」`,
				`Original chamber miniature in six-eight for ${m.lead} and ${m.reply} over a turning ${m.turns} figure, no vocals`,
				m.seconds,
				m.bpm,
			),
			loud: m.round === "all" ? -31 : -33,
		},
	]),
);

/** What a needle or a line does, in a few notes: over to the right it goes up, to the left down. */
type Cue = {
	means: string;
	/** What it is asked of LARM as, and `like` compares it with. */
	prompt: string;
	seconds: number;
	loud: number;
	/** Of whoever plays it: seconds, how long, pitch, strength. */
	notes: Readonly<
		Record<string, readonly (readonly [number, number, number, number])[]>
	>;
	alone?: true;
};
const sweep = (pitches: readonly number[], long: number) =>
	pitches.map(
		(pitch, n) =>
			[(n * long) / pitches.length, 1.4, pitch, 54 + (n % 4) * 3] as const,
	);
const UP = [50, 54, 57, 61, 62, 66, 69, 73, 74, 78, 81, 86] as const;
const cues: Record<string, Cue> = {
	twitch: {
		means: "針が右へ振れて、もどる",
		prompt: "Two quick high plucked string notes going up",
		seconds: 1.5,
		loud: -25,
		notes: {
			pizzicato: [
				[0, 0.2, 74, 100],
				[0.09, 0.4, 81, 112],
				[0.62, 0.3, 74, 58],
			],
			celesta: [
				[0.09, 1.2, 93, 76],
				[0.62, 0.8, 86, 42],
			],
		},
		alone: true,
	},
	"twitch-back": {
		means: "針が左へ振れて、もどる",
		prompt: "Two quick low plucked string notes going down",
		seconds: 1.5,
		loud: -25,
		notes: {
			pizzicato: [
				[0, 0.2, 69, 100],
				[0.09, 0.4, 62, 112],
				[0.62, 0.3, 69, 58],
			],
			celesta: [
				[0.09, 1.2, 74, 76],
				[0.62, 0.8, 81, 42],
			],
		},
		alone: true,
	},
	nudge: {
		means: "針が動く",
		prompt: "One soft high celesta note with a light pluck",
		seconds: 1.2,
		loud: -30,
		notes: {
			pizzicato: [[0, 0.3, 74, 74]],
			celesta: [[0.02, 1, 86, 66]],
		},
	},
	bump: {
		means: "針金が磁石につかえる",
		prompt: "One dull low marimba note, a soft wooden knock",
		seconds: 0.9,
		loud: -26,
		notes: {
			marimba: [[0, 0.5, 45, 112]],
			pizzicato: [[0, 0.3, 38, 100]],
		},
		alone: true,
	},
	swells: {
		means: "線がふくらむ",
		prompt: "A harp glissando going up",
		seconds: 2.6,
		loud: -29,
		notes: { harp: sweep(UP, 0.8), celesta: [[0.8, 1.6, 98, 48]] },
	},
	sinks: {
		means: "線がしぼむ",
		prompt: "A harp glissando going down",
		seconds: 2.6,
		loud: -29,
		notes: { harp: sweep(UP.toReversed(), 0.8) },
	},
	glows: {
		means: "明かりがともる",
		prompt: "Three soft bell notes ringing together",
		seconds: 3,
		loud: -29,
		notes: {
			celesta: [
				[0, 2.4, 81, 66],
				[0.14, 2.3, 86, 62],
				[0.3, 2.2, 90, 60],
			],
			vibraphone: [[0, 2.6, 62, 56]],
		},
	},
};
export const cuesOf = Object.fromEntries(
	Object.entries(cues).map(([id, { means, prompt, seconds, loud, alone }]) => [
		id,
		once(means, prompt, seconds, loud, { takes: 1, ...(alone && { alone }) }),
	]),
);

const scales = {
	major: [0, 2, 4, 5, 7, 9, 11],
	minor: [0, 2, 3, 5, 7, 9, 10],
} as const;
/** Two bars that ask and two that answer: quick beats, steps above the root, and how long. */
const lines: readonly (readonly (readonly [number, number, number])[])[] = [
	[
		[0, 4, 2.6],
		[3, 7, 1.6],
		[5, 6, 0.9],
		[6, 5, 2.6],
		[9, 4, 2.4],
	],
	[
		[1, 7, 1.7],
		[3, 8, 1.7],
		[5, 7, 0.9],
		[6, 4, 4.4],
	],
	[
		[0, 2, 4.6],
		[5, 3, 0.9],
		[6, 4, 5],
	],
	[
		[0, 4, 0.9],
		[1, 5, 0.9],
		[2, 7, 2.6],
		[6, 6, 1.6],
		[8, 4, 3],
	],
];
/** Up over the top and back: the seventh note would be the first again. */
const CIRCLE = [0, 2, 4, 7, 4, 2] as const;
type Part = {
	by: string;
	place: number;
	room: number;
	loud: number;
	notes: [at: number, beats: number, pitch: number, strength: number][];
};
/** These sound an octave below what is written for the rest. */
const deep = new Set(["bassoon", "cello", "french-horn"]);

function compose(m: Movement) {
	const own = m.minor ? scales.minor : scales.major;
	const home = 62 + (m.key ?? 0);
	const pitch = (step: number) =>
		home +
		12 * Math.floor(step / own.length) +
		own[((step % own.length) + own.length) % own.length]!;
	const [quick, tail] = [6, 2.2];
	const bars = Math.max(4, Math.round(((m.seconds - tail) * m.bpm) / (60 * 2)));
	/** Seconds of a quick beat. */
	const beat = (m.seconds - tail) / (bars * quick);
	const parts: Part[] = [];
	const player = (by: string, place: number, loud: number, room = 44) => {
		const notes: Part["notes"] = [];
		parts.push({ by, place, loud, room, notes });
		return (at: number, beats: number, step: number, strength: number) => {
			const [from, to] = [at * beat, (at + beats) * beat];
			if (m.hush?.some((it) => from < it[1] && to > it[0] - 0.4)) return;
			notes.push([
				at,
				beats,
				pitch(step) - (deep.has(by) ? 12 : 0),
				Math.round(strength),
			]);
		};
	};
	const lead = player(m.lead, 42, 74);
	const reply = player(m.reply, 86, 72);
	const turns = player(m.turns, 58, 62, 50);
	const bass = player("cello", 66, 58);
	const pluck = player("pizzicato", 62, 58);
	const bed = player("strings", 68, 40, 66);
	for (let i = 0; i < bars; i++) {
		const at = i * quick;
		if (i === bars - 1) {
			for (const [n, step] of [0, 2, 4, 7].entries())
				turns(at + n * 0.35, 6, step - 7, 46 - n * 2);
			bass(at, 5.4, -7, 44);
			bed(at, 5.6, -3, 38);
			lead(at + 1.4, 4.4, 4, 46);
			continue;
		}
		const root = i === bars - 2 ? 4 : m.roots[i % m.roots.length]!;
		const low = root > 2 ? root - 7 : root;
		const whole =
			m.round === "all" ||
			(m.opens !== undefined && at * beat >= m.opens - 0.2);
		// The circle: all of it, or a half that stops and waits for the next bar.
		if (m.round !== "none" || whole)
			for (const [n, step] of CIRCLE.entries())
				if (whole || n < 4)
					turns(
						at + n,
						whole ? 1.5 : n === 3 ? 3 : 1.3,
						low + step,
						(n ? 40 : 52) + (whole ? 3 : 0) - n,
					);
				else break;
		else if (i % 2 === 0) {
			turns(at, 5, low, 42);
			turns(at + 0.3, 5, low + 4, 36);
			turns(at + 3, 4, low + 9, 32);
		}
		if (whole) {
			pluck(at, 1, low - 7, 52);
			pluck(at + 3, 1, low - 3, 42);
		} else if (m.round === "half") pluck(at, 1.4, low - 7, 46);
		else bass(at, 5.6, low - 7, 40);
		if (m.round !== "half" || i % 4 >= 2) {
			bed(at, 5.8, low, 38);
			bed(at + 0.2, 5.5, low + 2, 32);
		}
		// Two bars ask, two answer, and after eight nobody has anything to say for two.
		if (i % 2 || i % 10 === 8 || i + 1 >= bars - 1) continue;
		const asks = i % 4 === 0;
		const line = lines[(m.line + (i % 10 >= 4 ? 1 : 0)) % lines.length]!;
		for (const [n, [t, step, long]] of line.entries())
			(asks ? lead : reply)(
				at + t,
				long,
				low + step + (asks ? 0 : -1 + (n === line.length - 1 ? 1 : 0)),
				(asks ? 54 : 49) - n,
			);
	}
	return { parts, bpm: 60 / beat, seconds: m.seconds, take: 1 };
}

if (import.meta.main) {
	const [studio, out, ...wanted] = process.argv.slice(2);
	if (!studio || !out)
		throw new Error("Expected the Csound project and an output directory");
	const { played } = await import(resolve(studio, "src/run.ts"));
	const { finished } = await import(resolve(studio, "src/finish.ts"));
	await mkdir(out, { recursive: true });
	const make = async (id: string) => {
		const m = movements[id];
		if (!m) throw new Error(`Unknown movement ${id}`);
		const raw = join(out, `.${id}-${process.pid}.wav`);
		try {
			await played(compose(m), raw);
			const { seconds, peak } = await finished(
				raw,
				join(out, `music-${id}-1.mp3`),
				{ seconds: m.seconds, loud: { all: -18 }, ends: 1.4 },
			);
			console.log(id, seconds, peak);
		} finally {
			await rm(raw, { force: true });
		}
	};
	const cue = async (id: string) => {
		const { notes, seconds } = cues[id]!;
		const raw = join(out, `.${id}-${process.pid}.wav`);
		try {
			await played(
				{
					// (At sixty to the minute a beat is a second.)
					bpm: 60,
					loose: 0,
					seconds,
					take: 1,
					parts: Object.entries(notes).map(([by, of]) => ({
						by,
						notes: of,
						loud: 100,
						place: 64,
						room: 40,
					})),
				},
				raw,
			);
			const made = await finished(raw, join(out, `${id}-1.mp3`), {
				seconds,
				loud: { peak: -6 },
				ends: 0.4,
			});
			console.log(id, made.seconds, made.peak);
		} finally {
			await rm(raw, { force: true });
		}
	};
	const all = wanted.length
		? wanted
		: [...Object.keys(movements), ...Object.keys(cues)];
	// (Four at a time.)
	while (all.length)
		await Promise.all(
			all.splice(0, 4).map((id) => (cues[id] ? cue(id) : make(id))),
		);
}
