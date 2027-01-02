/**
 * BGM と、札や矢印の動く合図。1小節は七つの音で一まわりし、八つ目で初めの音にもどる。空いたマスのある間は、三つ目の音だけが鳴らず、ガリウムが
 * 入る所で、七つがそろう。ヒ素を違う列に置いた所では、三つ目に合わない音が鳴る。
 * bun scripts/sound/mendeleev-music.ts <csound-studio> <output folder> [part or cue ...]
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { music, once } from "./kinds";

/** `ring`: all seven; the third left out; the third a wrong one; or no ring at all, but long notes. */
type Ring = "all" | "gap" | "wrong" | "none";
type Movement = {
	title: string;
	seconds: number;
	/** Of the seven of a bar, to the minute. */
	quick: number;
	lead: string;
	reply: string;
	ring: Ring;
	/** Which plays the ring. */
	turns: string;
	/** The steps on which the bars stand. */
	roots: readonly number[];
	/** Which of the lines it begins with. */
	line: number;
	/** From D up, and whether it is dark. */
	key?: number;
	minor?: boolean;
	/** From this second on all seven are there. */
	seated?: number;
};
const movements: Record<string, Movement> = {
	grain: {
		title: "小さなかけら",
		seconds: 51,
		quick: 138,
		lead: "clarinet",
		reply: "cello",
		ring: "gap",
		turns: "piano",
		roots: [0, 3, 1, 4],
		line: 2,
	},
	desk: {
		title: "机の上",
		seconds: 91,
		quick: 146,
		lead: "oboe",
		reply: "clarinet",
		ring: "none",
		turns: "nylon-guitar",
		roots: [0, 3, -2, 1, 4],
		line: 0,
	},
	seven: {
		title: "七つごと",
		seconds: 65,
		quick: 190,
		lead: "flute",
		reply: "clarinet",
		ring: "all",
		turns: "harp",
		roots: [0, 3, 1, 4, 0, 2],
		line: 3,
		key: 2,
	},
	wrong: {
		title: "合わない席",
		seconds: 37,
		quick: 160,
		lead: "bassoon",
		reply: "clarinet",
		ring: "wrong",
		turns: "pizzicato",
		roots: [0, 1, 0, 4],
		line: 1,
	},
	open: {
		title: "空いたマス",
		seconds: 76,
		quick: 144,
		lead: "oboe",
		reply: "cello",
		ring: "gap",
		turns: "harp",
		roots: [0, 3, 1, -2, 4],
		line: 2,
		key: 2,
	},
	society: {
		title: "本人のいない会",
		seconds: 49,
		quick: 176,
		lead: "bassoon",
		reply: "oboe",
		ring: "gap",
		turns: "pizzicato",
		roots: [0, 4, 0, 3, 1],
		line: 3,
	},
	around: {
		title: "まわりを見る",
		seconds: 113,
		quick: 158,
		lead: "clarinet",
		reply: "flute",
		ring: "gap",
		turns: "vibraphone",
		roots: [0, 1, 3, 4, -2, 2],
		line: 1,
	},
	wanted: {
		title: "人相書き",
		seconds: 51,
		quick: 150,
		lead: "french-horn",
		reply: "oboe",
		ring: "gap",
		turns: "piano",
		roots: [0, 3, 4, 1],
		line: 0,
		key: 3,
	},
	search: {
		title: "コニャックの町",
		seconds: 77,
		quick: 164,
		lead: "accordion",
		reply: "cello",
		ring: "none",
		turns: "nylon-guitar",
		roots: [0, 1, -2, 4, 3],
		line: 3,
		key: 5,
		minor: true,
	},
	news: {
		title: "とどいた知らせ",
		seconds: 56,
		quick: 156,
		lead: "clarinet",
		reply: "violin",
		ring: "gap",
		turns: "harp",
		roots: [0, 3, 1, 4],
		line: 0,
		key: 2,
	},
	doubt: {
		title: "まん中の数",
		seconds: 37,
		quick: 128,
		lead: "cello",
		reply: "clarinet",
		ring: "gap",
		turns: "piano",
		roots: [0, -2, 1, -1],
		line: 2,
		minor: true,
	},
	pores: {
		title: "見えないすき間",
		seconds: 59,
		quick: 148,
		lead: "clarinet",
		reply: "bassoon",
		ring: "gap",
		turns: "marimba",
		roots: [0, 1, 3, -2],
		line: 1,
		minor: true,
	},
	answer: {
		title: "七つがそろう",
		seconds: 59,
		quick: 172,
		lead: "french-horn",
		reply: "oboe",
		ring: "gap",
		turns: "harp",
		roots: [0, 3, 1, 4, 2],
		line: 3,
		key: 2,
		seated: 24,
	},
	photos: {
		title: "四枚の写真",
		seconds: 39,
		quick: 132,
		lead: "cello",
		reply: "clarinet",
		ring: "all",
		turns: "piano",
		roots: [0, 3, -2, 1, 4],
		line: 0,
	},
	blank: {
		title: "はてなと書いて",
		seconds: 33,
		quick: 152,
		lead: "flute",
		reply: "clarinet",
		ring: "gap",
		turns: "harp",
		roots: [0, 3, 1, 4],
		line: 1,
	},
};

export const musicOf = Object.fromEntries(
	Object.entries(movements).map(([id, m]) => [
		`music-${id}`,
		{
			...music(
				`BGM「${m.title}」`,
				`Original chamber miniature in seven-eight for ${m.lead} and ${m.reply} over a turning ${m.turns} figure, no vocals`,
				m.seconds,
				Math.round(m.quick / 2),
			),
			loud: m.ring === "all" ? -31 : -33,
		},
	]),
);

/** What a card or an arrow does, in a few notes. */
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
const major = [0, 2, 4, 5, 7, 9, 11] as const;
/** Fifteen cards, a step of the scale each: the eighth and the fifteenth are the first again, only higher. */
const DEALT = 0.26;
const dealt = Array.from({ length: 15 }, (_, n) => ({
	at: n * DEALT,
	pitch: 62 + 12 * Math.floor(n / 7) + major[n % 7]!,
	same: n % 7 === 0,
}));
const cues: Record<string, Cue> = {
	deals: {
		means: "札が、軽い順にならぶ",
		prompt: "A major scale plucked upwards on strings, note by note",
		seconds: 5.2,
		loud: -28,
		notes: {
			pizzicato: dealt.map(({ at, pitch, same }) => [
				at,
				0.3,
				pitch,
				same ? 104 : 76,
			]),
			celesta: dealt
				.filter(({ same }) => same)
				.map(({ at, pitch }) => [at, 1.3, pitch, 80]),
		},
	},
	folds: {
		means: "札の列が、七つで折り返す",
		prompt: "A quick harp glissando going down, then a soft bell chord",
		seconds: 2.4,
		loud: -29,
		notes: {
			harp: [86, 83, 81, 78, 76, 74, 71, 69, 66, 64, 62].map(
				(pitch, n) => [n * 0.06, 1.2, pitch, 62] as const,
			),
			celesta: [
				[0.75, 1.6, 74, 60],
				[0.75, 1.6, 78, 54],
				[0.75, 1.6, 81, 54],
			],
		},
	},
	lands: {
		means: "矢印や札が着く",
		prompt: "One soft marimba note with a light pluck",
		seconds: 1,
		loud: -30,
		notes: { marimba: [[0, 0.6, 69, 84]], pizzicato: [[0, 0.3, 57, 70]] },
	},
	clashes: {
		means: "合わない席に入る",
		prompt: "Two low piano notes that clash, short and dull",
		seconds: 1.6,
		loud: -26,
		notes: {
			piano: [
				[0, 0.8, 49, 84],
				[0, 0.8, 50, 80],
				[0, 0.8, 56, 66],
			],
			pizzicato: [[0, 0.3, 38, 96]],
		},
		alone: true,
	},
	"fits-low": {
		means: "札が、似た物の下に入る",
		prompt: "Two clear celesta notes going up",
		seconds: 1.4,
		loud: -28,
		notes: {
			celesta: [
				[0, 1, 74, 78],
				[0.09, 1, 78, 82],
			],
			pizzicato: [[0, 0.3, 62, 78]],
		},
	},
	"fits-mid": {
		means: "二枚目も、似た物の下に入る",
		prompt: "Two higher celesta notes going up",
		seconds: 1.4,
		loud: -28,
		notes: {
			celesta: [
				[0, 1, 78, 78],
				[0.09, 1, 81, 82],
			],
			pizzicato: [[0, 0.3, 66, 78]],
		},
	},
	"fits-high": {
		means: "三枚目も、ぴたっと入る",
		prompt: "Three bright celesta notes going up to a chord",
		seconds: 2,
		loud: -27,
		notes: {
			celesta: [
				[0, 1.5, 81, 80],
				[0.09, 1.5, 86, 86],
				[0.18, 1.4, 90, 72],
			],
			pizzicato: [
				[0, 0.3, 69, 82],
				[0.09, 0.3, 74, 82],
			],
		},
	},
	asks: {
		means: "はてな、と書く",
		prompt: "Three clarinet notes rising like a question",
		seconds: 2.2,
		loud: -28,
		notes: {
			clarinet: [
				[0, 0.3, 69, 70],
				[0.3, 0.3, 71, 72],
				[0.6, 1.2, 76, 74],
			],
			celesta: [[0.6, 1.4, 88, 60]],
		},
		alone: true,
	},
	answers: {
		means: "数が分かる",
		prompt: "Four bell notes going up to a bright chord",
		seconds: 2.6,
		loud: -28,
		notes: {
			celesta: [
				[0, 0.5, 74, 72],
				[0.12, 0.5, 78, 74],
				[0.24, 0.5, 81, 76],
				[0.36, 1.9, 86, 82],
			],
			vibraphone: [
				[0.36, 1.9, 62, 58],
				[0.36, 1.9, 69, 54],
			],
		},
	},
	glows: {
		means: "むらさきの線が見える",
		prompt: "High soft bells shimmering over a quiet string chord",
		seconds: 4,
		loud: -28,
		notes: {
			celesta: Array.from(
				{ length: 14 },
				(_, n) =>
					[
						n * 0.17,
						1.4,
						[86, 93, 90, 97][n % 4]!,
						38 + (n < 7 ? n : 14 - n) * 4,
					] as const,
			),
			strings: [
				[0, 3.2, 62, 56],
				[0, 3.2, 69, 52],
				[0.4, 2.8, 78, 48],
			],
		},
		alone: true,
	},
	seats: {
		means: "空いていたマスに入り、七つがそろう",
		prompt: "Seven harp notes in a ring ending in a warm full chord",
		seconds: 4,
		loud: -26,
		notes: {
			harp: [62, 66, 69, 74, 78, 74, 66].map(
				(pitch, n) => [n * 0.13, 1.6, pitch, n === 2 ? 98 : 70] as const,
			),
			celesta: [
				[0.26, 1.6, 81, 88],
				[0.95, 2.6, 86, 82],
				[0.95, 2.6, 90, 70],
			],
			strings: [
				[0.95, 2.6, 50, 66],
				[0.95, 2.6, 57, 62],
				[0.95, 2.6, 66, 60],
				[0.95, 2.6, 74, 58],
			],
		},
		alone: true,
	},
};
export const cuesOf = Object.fromEntries(
	Object.entries(cues).map(([id, { means, prompt, seconds, loud, alone }]) => [
		id,
		once(means, prompt, seconds, loud, { takes: 1, ...(alone && { alone }) }),
	]),
);

const scales = { major, minor: [0, 2, 3, 5, 7, 9, 10] } as const;
/** Two bars that ask and two that answer: beats, steps above the root, and how long. */
const lines: readonly (readonly (readonly [number, number, number])[])[] = [
	[
		[0, 4, 3.4],
		[4, 7, 2.7],
		[7, 6, 1.8],
		[9, 5, 1.8],
		[11, 4, 2.9],
	],
	[
		[0, 7, 1.8],
		[2, 8, 1.8],
		[4, 9, 2.7],
		[7, 7, 6.2],
	],
	[
		[0, 2, 6.6],
		[7, 4, 3.6],
		[11, 3, 2.9],
	],
	[
		[0, 4, 1.8],
		[2, 5, 1.8],
		[4, 7, 2.7],
		[7, 8, 3.6],
		[11, 7, 2.9],
	],
];
/** The chord, up over its octave and back; the eighth would be the first again. The third of them is heard only once in it. */
const RING = [0, 2, 4, 7, 9, 7, 2] as const;
const THIRD = 2;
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
	const own = scales[m.minor ? "minor" : "major"];
	const home = 62 + (m.key ?? 0);
	const pitch = (step: number) =>
		home +
		12 * Math.floor(step / own.length) +
		own[((step % own.length) + own.length) % own.length]!;
	const [seven, tail] = [RING.length, 2.2];
	const bars = Math.max(
		4,
		Math.round(((m.seconds - tail) * m.quick) / (60 * seven)),
	);
	/** Seconds of one of the seven. */
	const beat = (m.seconds - tail) / (bars * seven);
	const parts: Part[] = [];
	const player = (by: string, place: number, loud: number, room = 44) => {
		const notes: Part["notes"] = [];
		parts.push({ by, place, loud, room, notes });
		return (
			at: number,
			beats: number,
			step: number,
			strength: number,
			off = 0,
		) => {
			notes.push([
				at,
				beats,
				pitch(step) + off - (deep.has(by) ? 12 : 0),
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
		const at = i * seven;
		if (i === bars - 1) {
			for (const [n, step] of [0, 2, 4, 7].entries())
				turns(at + n * 0.4, 6.5, step - 7, 46 - n * 2);
			bass(at, 6, -7, 44);
			bed(at, 6.2, -3, 38);
			lead(at + 1.6, 5, 4, 46);
			continue;
		}
		const root = i === bars - 2 ? 4 : m.roots[i % m.roots.length]!;
		const low = root > 2 ? root - seven : root;
		const ring =
			m.seated !== undefined && at * beat >= m.seated - 0.2 ? "all" : m.ring;
		if (ring === "none") {
			if (i % 2 === 0) {
				turns(at, 6, low, 42);
				turns(at + 0.35, 6, low + 4, 36);
				turns(at + 4, 4, low + 9, 32);
			}
			bass(at, 6.6, low - 7, 40);
		} else
			for (const [n, step] of RING.entries()) {
				if (n === THIRD && ring === "gap") continue;
				turns(
					at + n,
					ring === "gap" && n === THIRD - 1 ? 1 : 1.5,
					low + step,
					(n === 0 ? 52 : n === 4 ? 46 : 40) + (ring === "all" ? 3 : 0),
					n === THIRD && ring === "wrong" ? -1 : 0,
				);
			}
		if (ring !== "none") pluck(at, 1.4, low - 7, ring === "all" ? 52 : 46);
		if (ring === "all" || ring === "wrong") pluck(at + 4, 1.2, low - 3, 42);
		if (ring === "all" || i % 4 >= 2) {
			bed(at, 6.8, low, 38);
			bed(at + 0.2, 6.5, low + 2, 32);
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
	const make = async (
		name: string,
		piece: object,
		how: { seconds: number; loud: object; ends: number },
	) => {
		const raw = join(out, `.${name}-${process.pid}.wav`);
		try {
			await played(piece, raw);
			const { seconds, peak } = await finished(
				raw,
				join(out, `${name}-1.mp3`),
				how,
			);
			console.log(name, seconds, peak);
		} finally {
			await rm(raw, { force: true });
		}
	};
	const movement = (id: string) => {
		const m = movements[id];
		if (!m) throw new Error(`Unknown movement ${id}`);
		const { seconds } = m;
		const how = { seconds, loud: { all: -18 }, ends: 1.4 };
		return make(`music-${id}`, compose(m), how);
	};
	const cue = (id: string) => {
		const { notes, seconds } = cues[id]!;
		const parts = Object.entries(notes).map(([by, of]) => ({
			by,
			notes: of,
			loud: 100,
			place: 64,
			room: 40,
		}));
		return make(
			id,
			// (At sixty to the minute a beat is a second.)
			{ bpm: 60, loose: 0, seconds, take: 1, parts },
			{ seconds, loud: { peak: -6 }, ends: 0.4 },
		);
	};
	const all = wanted.length
		? wanted
		: [...Object.keys(movements), ...Object.keys(cues)];
	// (Four at a time.)
	while (all.length)
		await Promise.all(
			all.splice(0, 4).map((id) => (cues[id] ? cue(id) : movement(id))),
		);
}
