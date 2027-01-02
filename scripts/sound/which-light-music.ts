/**
 * 三つの光は、三つの音。左から低い順に鳴る。右の光が消えている間は、三つ目の音の所が空く。答え合わせの後は、順が逆になる。
 * 光がすれちがう所では、上る節と下る節が、同じ音で出会って、そのまま先へ行く。
 * bun scripts/sound/which-light-music.ts <csound-studio> <output folder> [piece or cue ...]
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { music, once } from "./kinds";

/** What the three tones do: all three, the last left out, the other way round, or two lines that meet and go on. */
type Lights = "all" | "out" | "turned" | "cross";
type Piece = {
	title: string;
	/** Longer than the scenes that it is played under. */
	seconds: number;
	bpm: number;
	lead: string;
	reply: string;
	/** The steps that the bars stand on. */
	bass: readonly number[];
	lights: Lights;
	/** How much there is under it: hardly anything, one who walks, or one who is on their way. */
	under: "still" | "walks" | "goes";
	/** It ends on all three tones. */
	arrives?: true;
};
const pieces: Record<string, Piece> = {
	dark: {
		title: "消えた光",
		seconds: 50,
		bpm: 72,
		lead: "vibraphone",
		reply: "cello",
		bass: [0, 0, -2, 0],
		lights: "out",
		under: "still",
	},
	copies: {
		title: "本を写す人",
		seconds: 104,
		bpm: 88,
		lead: "nylon-guitar",
		reply: "recorder",
		bass: [0, 3, 0, 4, -2, 3, 1, 4],
		lights: "all",
		under: "walks",
	},
	enemy: {
		title: "読むものすべての敵",
		seconds: 42,
		bpm: 66,
		lead: "cello",
		reply: "oboe",
		bass: [0, -2, -1, 0],
		lights: "all",
		under: "still",
	},
	window: {
		title: "明るい窓",
		seconds: 92,
		bpm: 84,
		lead: "harp",
		reply: "recorder",
		bass: [0, 3, 1, 4, 0, -2, 3, 4],
		lights: "all",
		under: "walks",
	},
	lamps: {
		title: "三つのランプ",
		seconds: 112,
		bpm: 80,
		lead: "vibraphone",
		reply: "clarinet",
		bass: [0, 0, 3, 0, -2, -2, 4, 0],
		lights: "all",
		under: "goes",
	},
	again: {
		title: "最初の壁",
		seconds: 36,
		bpm: 72,
		lead: "vibraphone",
		reply: "cello",
		bass: [0, 0, -2, 0],
		lights: "out",
		under: "still",
	},
	covers: {
		title: "右をかくすと、左",
		seconds: 44,
		bpm: 104,
		lead: "pizzicato",
		reply: "clarinet",
		bass: [0, 3, 1, 4],
		lights: "turned",
		under: "walks",
	},
	crosses: {
		title: "すれちがう道",
		seconds: 104,
		bpm: 92,
		lead: "recorder",
		reply: "clarinet",
		bass: [0, 3, 1, 4, 0, -2, 3, 4],
		lights: "cross",
		under: "goes",
	},
	own: {
		title: "すててください",
		seconds: 58,
		bpm: 76,
		lead: "clarinet",
		reply: "cello",
		bass: [0, -2, 3, 4, 0, 1, 3, 4],
		lights: "all",
		under: "still",
	},
	student: {
		title: "なやむ学生",
		seconds: 76,
		bpm: 96,
		lead: "oboe",
		reply: "nylon-guitar",
		bass: [0, 4, 0, 3, 1, 4, 3, 4],
		lights: "all",
		under: "walks",
	},
	sky: {
		title: "雲と鳥",
		seconds: 62,
		bpm: 88,
		lead: "flute",
		reply: "recorder",
		bass: [0, 3, 1, 4, 0, 3, -2, 4],
		lights: "cross",
		under: "goes",
	},
	eye: {
		title: "目の奥",
		seconds: 92,
		bpm: 80,
		lead: "bassoon",
		reply: "harp",
		bass: [0, 1, 0, 4, -2, 1, 3, 4],
		lights: "cross",
		under: "walks",
	},
	too: {
		title: "この人の本も",
		seconds: 38,
		bpm: 70,
		lead: "cello",
		reply: "harp",
		bass: [0, -2, 3, 4],
		lights: "turned",
		under: "still",
	},
	yours: {
		title: "あなたの番",
		seconds: 40,
		bpm: 100,
		lead: "pizzicato",
		reply: "flute",
		bass: [0, 3, 1, 4],
		lights: "all",
		under: "walks",
	},
	last: {
		title: "たしかめてから",
		seconds: 56,
		bpm: 76,
		lead: "vibraphone",
		reply: "recorder",
		bass: [0, 3, -2, 4, 0, 3, 1, 4],
		lights: "turned",
		under: "goes",
		arrives: true,
	},
};

export const musicOf = Object.fromEntries(
	Object.entries(pieces).map(([id, { title, lead, reply, seconds, bpm }]) => [
		`music-${id}`,
		{
			...music(
				`BGM「${title}」`,
				`Original chamber piece for ${lead} and ${reply} on three tones, plucked strings under it, no vocals`,
				seconds,
				bpm,
			),
			loud: -32,
		},
	]),
);

/** What is heard as a light goes, as three come, and as they are the other way round: seconds, how long, the key and how strong. */
type Cue = {
	means: string;
	prompt: string;
	seconds: number;
	loud: number;
	notes: Readonly<
		Record<string, readonly (readonly [number, number, number, number])[]>
	>;
};
const cues: Record<string, Cue> = {
	out: {
		means: "光が一つ消える",
		prompt: "One muted vibraphone note that stops short, and a low soft pluck",
		seconds: 1.6,
		loud: -27,
		notes: {
			vibraphone: [[0, 0.25, 69, 84]],
			pizzicato: [
				[0.12, 0.4, 57, 70],
				[0.3, 0.8, 50, 74],
			],
		},
	},
	three: {
		means: "光が三つならぶ",
		prompt: "Three clear vibraphone notes going up",
		seconds: 2.6,
		loud: -28,
		notes: {
			vibraphone: [
				[0, 1.6, 62, 74],
				[0.22, 1.6, 65, 76],
				[0.44, 1.8, 69, 80],
			],
		},
	},
	turned: {
		means: "左右が、反対だった",
		prompt: "Three vibraphone notes going down, and a soft low chord",
		seconds: 3,
		loud: -26,
		notes: {
			vibraphone: [
				[0, 1.4, 69, 82],
				[0.22, 1.4, 65, 80],
				[0.44, 2, 62, 84],
			],
			pizzicato: [[0.44, 0.6, 50, 78]],
			strings: [
				[0.44, 2, 57, 46],
				[0.44, 2, 65, 40],
			],
		},
	},
	meets: {
		means: "まっすぐな道が、着く",
		prompt: "One soft harp chord with a light pluck",
		seconds: 1.8,
		loud: -28,
		notes: {
			harp: [
				[0, 1.4, 62, 70],
				[0.05, 1.4, 69, 72],
				[0.1, 1.4, 74, 74],
			],
			pizzicato: [[0, 0.3, 50, 72]],
		},
	},
};
export const cuesOf = Object.fromEntries(
	Object.entries(cues).map(([id, { means, prompt, seconds, loud }]) => [
		id,
		once(means, prompt, seconds, loud, { takes: 1 }),
	]),
);

/** Steps of the scale of D that has a minor third and a major sixth. */
const pitch = (step: number) =>
	50 +
	12 * Math.floor(step / 7) +
	[0, 2, 3, 5, 7, 9, 10][((step % 7) + 7) % 7]!;
const BEATS = 4;
/** The lights from the left to the right, as steps over what the bar stands on. */
const TONES = [7, 9, 11] as const;

type Part = {
	by: string;
	place: number;
	loud: number;
	room: number;
	notes: [at: number, beats: number, pitch: number, strength: number][];
};
function compose(m: Piece) {
	const parts: Part[] = [];
	const bars = Math.round(((m.seconds - 1.6) * m.bpm) / (60 * BEATS));
	const beat = (m.seconds - 1.6) / (bars * BEATS);
	const seat = (by: string, place: number, loud: number, room = 40) => {
		const notes: Part["notes"] = [];
		parts.push({ by, place, loud, room, notes });
		return (at: number, long: number, step: number, strength: number) => {
			notes.push([at, long, pitch(step), strength]);
		};
	};
	const lead = seat(m.lead, 42, 76);
	const reply = seat(m.reply, 86, 68);
	const low = seat(m.under === "still" ? "cello" : "pizzicato", 62, 66, 32);
	const touch = seat("nylon-guitar", 52, 52);
	const bed = seat("strings", 72, 34, 64);
	for (let i = 0; i < bars; i++) {
		const start = i * BEATS;
		if (i === bars - 1) {
			low(start, 2, -7, 52);
			bed(start, BEATS - 0.2, 4, 40);
			const last = m.arrives ? TONES : TONES.slice(0, 1);
			for (const [k, tone] of last.entries())
				lead(start + 0.1 + k * 0.5, 2.6 - k * 0.5, tone, 50);
			continue;
		}
		const root = m.bass[i % m.bass.length]!;
		const down = root > 2 ? root - 7 : root;
		if (m.under === "still") {
			if (i % 2 === 0) low(start, 3.4, down, 44);
		} else {
			low(start, 0.9, down, 52);
			low(start + 2, 0.8, down + 4, 42);
			const each = m.under === "goes" ? [0.5, 1, 1.5, 2.5, 3, 3.5] : [1, 3];
			for (const [k, at] of each.entries())
				touch(start + at, 0.6, root + [4, 7, 9][k % 3]!, 37);
		}
		if (i % 2 === 0)
			for (const above of [2, 4]) bed(start, 2 * BEATS - 0.2, root + above, 37);
		// Of four bars, the lights have two, whoever answers has the third, and there is nothing in the last.
		const bar = i % 4;
		if (m.lights === "cross") {
			if (bar > 1) continue;
			// (One goes up and the other down, and in the middle both are on the same tone.)
			for (let k = 0; k < 4; k++) {
				const at = start + k + 0.05;
				const gone = 4 * bar + k;
				if (gone > 6) continue;
				lead(at, 0.95, 7 + gone, 50 + 2 * gone);
				reply(at, 0.95, 13 - gone, 50);
			}
			continue;
		}
		if (bar < 2) {
			const seen = m.lights === "out" ? TONES.slice(0, 2) : TONES;
			const row = m.lights === "turned" ? [...seen].reverse() : seen;
			for (const [k, tone] of row.entries())
				lead(start + k + 0.05, k === 2 ? 1.8 : 0.95, tone + (bar ? 1 : 0), 54);
		} else if (bar === 2 && m.lights !== "out") {
			for (const [k, tone] of [12, 11, 9, 10].entries())
				reply(start + k * 0.75 + 0.5, k === 3 ? 1.4 : 0.7, tone, 52 - 2 * k);
		}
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
	const cue = ({ notes, seconds }: Cue) => {
		const parts = Object.entries(notes).map(([by, of]) => ({
			by,
			notes: of,
			loud: 100,
			place: 64,
			room: 40,
		}));
		// (At sixty to the minute a beat is a second.)
		return [
			{ bpm: 60, loose: 0, seconds, take: 1, parts },
			{ seconds, loud: { peak: -6 }, ends: 0.4 },
		] as const;
	};
	const all = wanted.length
		? wanted
		: [...Object.keys(pieces), ...Object.keys(cues)];
	// (Four at a time.)
	while (all.length)
		await Promise.all(
			all.splice(0, 4).map((id) => {
				const [piece, short] = [pieces[id], cues[id]];
				if (short) return make(id, ...cue(short));
				if (!piece) throw new Error(`Unknown piece ${id}`);
				const { seconds } = piece;
				const how = { seconds, loud: { all: -18 }, ends: 1.2 };
				return make(`music-${id}`, compose(piece), how);
			}),
		);
}
