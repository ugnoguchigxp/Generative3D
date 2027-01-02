/**
 * 人形の顔は、なぜ変わる？ でっぱりが来ると一つだけ上がる音が、どの曲の下でも回っている。
 * bun scripts/sound/hisashige-music.ts <csound-studio> <output folder> [scene ...]
 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { music } from "./kinds";

type Feel = "works" | "wonder" | "walk" | "fair" | "low" | "warm";
type Movement = {
	title: string;
	seconds: number;
	bpm: number;
	feel: Feel;
	lead: string;
	reply: string;
	/** The key at home, from D up. */
	key?: number;
	/** The steps on which the bars stand. */
	roots: readonly number[];
	/** Which of the lines it begins with. */
	line: number;
	/** When only the works are heard, for somebody thinks. */
	hush?: readonly (readonly [number, number])[];
};
const movements: Record<string, Movement> = {
	"first-arrow": {
		title: "一本目の矢",
		seconds: 20,
		bpm: 92,
		feel: "works",
		lead: "koto",
		reply: "flute",
		roots: [0, 2, 1, 0],
		line: 0,
	},
	"second-arrow": {
		title: "二本目の矢",
		seconds: 38,
		bpm: 84,
		feel: "wonder",
		lead: "koto",
		reply: "clarinet",
		roots: [0, 3, 1, 2, 4, 0],
		line: 1,
	},
	"inside-the-box": {
		title: "箱の中",
		seconds: 42,
		bpm: 100,
		feel: "works",
		lead: "marimba",
		reply: "bassoon",
		key: 2,
		roots: [0, 1, 3, 2],
		line: 2,
	},
	"one-bump": {
		title: "でっぱり",
		seconds: 38,
		bpm: 106,
		feel: "works",
		lead: "bassoon",
		reply: "marimba",
		roots: [0, 0, 2, 1, 3, 0],
		line: 3,
	},
	"seven-boards": {
		title: "七枚の板",
		seconds: 21,
		bpm: 114,
		feel: "works",
		lead: "marimba",
		reply: "koto",
		key: 5,
		roots: [0, 2, 3, 1],
		line: 0,
	},
	"no-board": {
		title: "動かない顔",
		seconds: 34,
		bpm: 78,
		feel: "wonder",
		lead: "flute",
		reply: "koto",
		key: 5,
		roots: [0, 4, 2, 1],
		line: 2,
	},
	"side-by-side": {
		title: "見ている人の心",
		seconds: 54,
		bpm: 74,
		feel: "warm",
		lead: "koto",
		reply: "cello",
		roots: [0, 3, 1, 4, 2, 0],
		line: 1,
	},
	"from-kurume": {
		title: "久留米の人",
		seconds: 14,
		bpm: 84,
		feel: "warm",
		lead: "shakuhachi",
		reply: "koto",
		roots: [0, 3, 0],
		line: 0,
	},
	"the-locked-drawer": {
		title: "開かない引き出し",
		seconds: 31,
		bpm: 104,
		feel: "works",
		lead: "shamisen",
		reply: "flute",
		key: -2,
		roots: [0, 2, 0, 3, 1],
		line: 2,
	},
	"two-wishes": {
		title: "二つの願い",
		seconds: 52,
		bpm: 68,
		feel: "warm",
		lead: "clarinet",
		reply: "koto",
		key: -2,
		roots: [0, 1, 3, 4, 2, 0],
		line: 0,
	},
	"a-heap-of-money": {
		title: "からくり見せ物",
		seconds: 50,
		bpm: 126,
		feel: "fair",
		lead: "flute",
		reply: "shamisen",
		key: 3,
		roots: [0, 0, 2, 1, 3, 1],
		line: 3,
	},
	"nothing-but-rain": {
		title: "雨、雨、また雨",
		seconds: 18,
		bpm: 66,
		feel: "low",
		lead: "shamisen",
		reply: "bassoon",
		key: 3,
		roots: [0, 3, 1, 0],
		line: 1,
	},
	"something-of-use": {
		title: "役に立つ物",
		seconds: 40,
		bpm: 76,
		feel: "warm",
		lead: "nylon-guitar",
		reply: "clarinet",
		roots: [0, 2, 4, 1, 3, 0],
		line: 2,
	},
	"the-fire": {
		title: "町の火",
		seconds: 24,
		bpm: 88,
		feel: "low",
		lead: "cello",
		reply: "timpani",
		key: -3,
		roots: [0, 1, 0, 4],
		line: 3,
	},
	"two-tubs": {
		title: "たるが二つ",
		seconds: 18,
		bpm: 58,
		feel: "low",
		lead: "shakuhachi",
		reply: "cello",
		key: -3,
		roots: [0, 3, 0],
		line: 0,
	},
	"to-fushimi": {
		title: "伏見への道",
		seconds: 18,
		bpm: 84,
		feel: "walk",
		lead: "shakuhachi",
		reply: "koto",
		roots: [0, 2, 3, 1],
		line: 1,
	},
	"the-mouse": {
		title: "油の番",
		seconds: 65,
		bpm: 98,
		feel: "works",
		lead: "pizzicato",
		reply: "bassoon",
		key: 2,
		roots: [0, 3, 1, 2, 0, 4],
		line: 3,
	},
	"everlasting-light": {
		title: "つきない明かり",
		seconds: 52,
		bpm: 80,
		feel: "wonder",
		lead: "clarinet",
		reply: "harp",
		key: 2,
		roots: [0, 1, 4, 2, 3, 0],
		line: 0,
	},
	"above-the-roof": {
		title: "屋根より高く",
		seconds: 48,
		bpm: 112,
		feel: "fair",
		lead: "french-horn",
		reply: "flute",
		key: 5,
		roots: [0, 2, 1, 3, 0, 4],
		line: 1,
	},
	"a-heavy-sword": {
		title: "りっぱな刀",
		seconds: 36,
		bpm: 96,
		feel: "works",
		lead: "bassoon",
		reply: "shamisen",
		key: -2,
		roots: [0, 0, 3, 1],
		line: 2,
	},
	"stretching-hours": {
		title: "のびちぢみする時間",
		seconds: 61,
		bpm: 90,
		feel: "wonder",
		lead: "koto",
		reply: "clarinet",
		key: -2,
		roots: [0, 2, 1, 4, 3, 1, 0],
		line: 3,
	},
	"fifty-days": {
		title: "五十日あまり",
		seconds: 30,
		bpm: 88,
		feel: "walk",
		lead: "flute",
		reply: "koto",
		key: 5,
		roots: [0, 3, 2, 1],
		line: 0,
	},
	"the-tangle": {
		title: "もつれた糸",
		seconds: 30,
		bpm: 64,
		feel: "warm",
		lead: "cello",
		reply: "nylon-guitar",
		key: 5,
		roots: [0, 4, 1, 3, 2, 0],
		line: 1,
	},
	"the-beetle": {
		title: "虫の歯車",
		seconds: 38,
		bpm: 108,
		feel: "works",
		lead: "celesta",
		reply: "marimba",
		roots: [0, 1, 2, 1, 3, 0],
		line: 2,
	},
	"ten-thousand-years": {
		title: "万年の時計",
		seconds: 48,
		bpm: 72,
		feel: "wonder",
		lead: "celesta",
		reply: "french-horn",
		roots: [0, 2, 4, 1, 3, 0],
		line: 1,
	},
	"foreign-ships": {
		title: "外国の船",
		seconds: 22,
		bpm: 84,
		feel: "walk",
		lead: "french-horn",
		reply: "clarinet",
		key: -3,
		roots: [0, 3, 1, 4],
		line: 3,
	},
	"the-tub-again": {
		title: "たるが、また",
		seconds: 18,
		bpm: 102,
		feel: "works",
		lead: "bassoon",
		reply: "koto",
		key: 2,
		roots: [0, 2, 0],
		line: 1,
	},
	"summer-snow": {
		title: "夏の雪",
		seconds: 54,
		bpm: 82,
		feel: "wonder",
		lead: "harp",
		reply: "flute",
		key: 7,
		roots: [0, 1, 3, 2, 4, 0],
		line: 2,
	},
	"any-machine": {
		title: "東京の店",
		seconds: 15,
		bpm: 104,
		feel: "walk",
		lead: "clarinet",
		reply: "nylon-guitar",
		key: 3,
		roots: [0, 2, 3, 0],
		line: 0,
	},
	"behind-his-back": {
		title: "損ばかり",
		seconds: 14,
		bpm: 96,
		feel: "works",
		lead: "clarinet",
		reply: "bassoon",
		key: 3,
		roots: [0, 3, 1, 0],
		line: 3,
	},
	"sent-away": {
		title: "こっそり",
		seconds: 23,
		bpm: 82,
		feel: "works",
		lead: "pizzicato",
		reply: "clarinet",
		key: 3,
		roots: [0, 1, 4, 0],
		line: 1,
	},
	"he-runs-after": {
		title: "追いかける",
		seconds: 22,
		bpm: 128,
		feel: "fair",
		lead: "clarinet",
		reply: "flute",
		key: 3,
		roots: [0, 2, 1, 0],
		line: 2,
	},
	"the-request": {
		title: "ことわった仕事",
		seconds: 36,
		bpm: 66,
		feel: "warm",
		lead: "cello",
		reply: "clarinet",
		roots: [0, 4, 2, 3, 1, 0],
		line: 3,
	},
	"three-powers": {
		title: "ばねと空気と水",
		seconds: 34,
		bpm: 76,
		feel: "warm",
		lead: "french-horn",
		reply: "harp",
		key: 2,
		roots: [0, 1, 2, 3, 4, 0],
		line: 0,
	},
	"once-more": {
		title: "もう一度、あの顔",
		seconds: 19,
		bpm: 70,
		feel: "wonder",
		lead: "koto",
		reply: "clarinet",
		roots: [0, 3, 1, 0],
		line: 1,
	},
	"make-one": {
		title: "あなたの板",
		seconds: 56,
		bpm: 110,
		feel: "works",
		lead: "marimba",
		reply: "flute",
		roots: [0, 2, 1, 3, 4, 0],
		line: 0,
	},
};

export const musicOf = Object.fromEntries(
	Object.entries(movements).map(([id, m]) => [
		`music-${id}`,
		{
			...music(
				`BGM「${m.title}」`,
				`Original Japanese chamber miniature for ${m.lead} and ${m.reply} over a ticking wooden pattern, no vocals`,
				m.seconds,
				m.bpm,
			),
			loud: m.feel === "fair" ? -30 : -32,
		},
	]),
);

const scales = {
	yo: [0, 2, 5, 7, 9],
	in: [0, 1, 5, 7, 8],
} as const;
/** What is said in two bars, and answered in the next two: beats, steps from the root, and how long. */
const lines: readonly (readonly (readonly [number, number, number])[])[] = [
	[
		[0.5, 5, 0.5],
		[1, 6, 0.5],
		[1.5, 7, 1.4],
		[4, 6, 0.5],
		[4.5, 5, 0.5],
		[5, 3, 2],
	],
	[
		[0, 7, 1.4],
		[1.5, 6, 0.5],
		[2, 5, 1],
		[3, 3, 0.9],
		[4.5, 4, 0.5],
		[5, 5, 2.2],
	],
	[
		[1, 5, 0.4],
		[1.5, 5, 0.4],
		[2, 8, 1.6],
		[4, 7, 0.9],
		[5, 6, 0.5],
		[5.5, 5, 1.8],
	],
	[
		[0, 3, 0.9],
		[1, 5, 0.9],
		[2, 4, 0.5],
		[2.5, 6, 1.3],
		[5, 5, 0.5],
		[5.5, 3, 0.5],
		[6, 5, 1.4],
	],
];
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
	const own = m.feel === "low" ? scales.in : scales.yo;
	const home = 50 + (m.key ?? 0);
	const pitch = (step: number) =>
		home +
		12 * Math.floor(step / own.length) +
		own[((step % own.length) + own.length) % own.length]!;
	const metre = 4;
	const bars = Math.max(
		3,
		Math.round(((m.seconds - 1.8) * m.bpm) / (60 * metre)),
	);
	const beat = (m.seconds - 1.8) / (bars * metre);
	const parts: Part[] = [];
	const player = (by: string, place: number, loud: number, room = 40) => {
		const notes: Part["notes"] = [];
		parts.push({ by, place, loud, room, notes });
		return (
			at: number,
			beats: number,
			step: number,
			strength: number,
			thinks = false,
		) => {
			if (
				!thinks &&
				m.hush?.some(
					([from, to]) => at * beat < to && (at + beats) * beat > from - 0.5,
				)
			)
				return;
			notes.push([
				at,
				beats,
				pitch(step) - (deep.has(by) && step > 2 ? 12 : 0),
				strength,
			]);
		};
	};
	const lead = player(m.lead, 40, 77);
	const reply = player(m.reply, 88, 74);
	const works = player("marimba", 58, 58, 32);
	const bass = player(m.feel === "low" ? "cello" : "pizzicato", 64, 70);
	const bed = player("strings", 68, 40, 64);
	const over = player(m.feel === "warm" ? "nylon-guitar" : "harp", 52, 62, 50);
	const drum = player("taiko", 64, 62, 45);
	const line = (i: number) => lines[(m.line + i) % lines.length]!;
	for (let i = 0; i < bars; i++) {
		const at = i * metre;
		const last = i === bars - 1;
		const root = last ? 0 : m.roots[i % m.roots.length]!;
		if (last) {
			bass(at, 2, -5, 54);
			bed(at, 3.6, 3, 42);
			over(at, 2, 0, 50);
			over(at + 0.12, 2, 3, 46);
			over(at + 0.24, 2.2, 5, 46);
			lead(at + 0.36, 2.4, 5, 50);
			continue;
		}
		// A board with one bump: of eight even notes one stands out, and it comes a little later in every bar.
		if (m.feel === "works" || m.feel === "fair")
			for (let n = 0; n < 8; n++) {
				const up = n === (i * 3 + 2) % 8;
				works(
					at + n / 2,
					0.3,
					root + (up ? 8 : 5),
					up ? 58 : 38 - (n % 2) * 6,
					m.feel === "works",
				);
			}
		else if (m.feel === "wonder")
			for (let n = 0; n < 4; n++)
				over(at + n, 1.6, root + [0, 3, 5, 8][(n + i) % 4]!, 48 - n * 3);
		else if (m.feel === "warm")
			for (const [n, step] of [0, 3, 5, 3].entries())
				over(at + n, 1.2, root + step, n ? 40 : 50);
		else if (m.feel === "walk") {
			over(at, 0.8, root + 3, 48);
			over(at + 1, 0.5, root + 5, 38);
			over(at + 2, 0.8, root + 3, 44);
			over(at + 3, 0.5, root + 6, 36);
		} else bed(at + 0.1, 3.7, root + 3, 34);
		bass(at, m.feel === "low" ? 3.6 : 0.9, root - 5, i % 2 ? 48 : 56);
		if (m.feel === "walk" || m.feel === "fair") bass(at + 2, 0.7, root - 2, 44);
		if (m.feel === "fair") {
			drum(at, 0.5, 0, 56);
			drum(at + 1.5, 0.4, 0, 38);
			drum(at + 2, 0.5, 0, 48);
		} else if (m.feel === "low" && i % 2 === 0) drum(at, 1, -5, 40);
		if (m.feel === "warm" || m.feel === "wonder" || m.feel === "low") {
			bed(at, 3.8, root, 40);
			if (i % 2) bed(at + 0.2, 3.5, root + 3, 34);
		}
		// Two bars ask, two answer; after eight, two in which nobody has anything to say.
		if (i % 2 || i % 10 === 8 || i + 1 >= bars - 1) continue;
		const asks = i % 4 === 0;
		const sparse = m.feel === "low";
		for (const [n, [t, step, long]] of line(i / 2).entries()) {
			if (sparse && n % 2) continue;
			(asks ? lead : reply)(
				at + t,
				sparse ? long * 1.7 : long,
				root + step,
				(asks ? 54 : 48) - n,
			);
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
	const make = async (id: string) => {
		const m = movements[id];
		if (!m) throw new Error(`Unknown movement ${id}`);
		const raw = join(out, `.${id}-${process.pid}.wav`);
		try {
			await played(compose(m), raw);
			const { seconds, peak } = await finished(
				raw,
				join(out, `music-${id}-1.mp3`),
				{ seconds: m.seconds, loud: { all: -18 }, ends: 1.3 },
			);
			console.log(id, seconds, peak);
		} finally {
			await rm(raw, { force: true });
		}
	};
	const all = wanted.length ? wanted : Object.keys(movements);
	// (Four at a time.)
	while (all.length) await Promise.all(all.splice(0, 4).map(make));
}
