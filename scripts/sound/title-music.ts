/**
 * What is heard as a work begins with its title, and once it is over: a short theme of its own. It comes with the letters
 * of the title (../../src/props/titlepiece), and is answered by a chord as the names do. Under the last picture, which
 * stands still, the same theme comes once more, slowly, and home.
 * bun scripts/sound/title-music.ts <csound-studio> [work ...]
 */
import { readFileSync } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { Work } from "../../src/play";
import { repositoryRoot } from "../root";
import { music } from "./kinds";
import type { Score } from "./score";
import { type Theme, themes } from "./title-themes";

const root = repositoryRoot();

/** Seconds of the title, and of the picture that stands still and goes dark. */
const LONG = { title: 5, end: 12 };
/** Seconds in which the letters come, and at which the names do. */
const LETTERS = [0.35, 1.75] as const;
const NAMES = 1.9;

const scales = {
	major: [0, 2, 4, 5, 7, 9, 11],
	minor: [0, 2, 3, 5, 7, 8, 10],
	dorian: [0, 2, 3, 5, 7, 9, 10],
	hijaz: [0, 1, 4, 5, 7, 8, 10],
	// (Of these there are but five.)
	yo: [0, 2, 5, 7, 9],
	in: [0, 1, 5, 7, 8],
} as const;
export type Scale = keyof typeof scales;
/** The chords, by the steps of the scale, that lead home, and that at home. */
const homewards: Record<Scale, readonly (readonly number[])[]> = {
	major: [
		[3, 5, 7],
		[1, 3, 4],
		[0, 2, 4],
	],
	minor: [
		[5, 7, 9],
		[6, 8, 10],
		[0, 2, 4],
	],
	dorian: [
		[3, 5, 7],
		[6, 8, 10],
		[0, 2, 4],
	],
	hijaz: [
		[3, 5, 7],
		[1, 3, 5],
		[0, 2, 4],
	],
	yo: [
		[2, 4, 5],
		[1, 3, 6],
		[0, 3, 5],
	],
	in: [
		[2, 4, 5],
		[1, 2, 4],
		[0, 3, 5],
	],
};

type Note = [second: number, length: number, key: number, velocity: number];
type Part = {
	by: string;
	place: number;
	loud: number;
	room: number;
	notes: Note[];
};
const part = (
	by: string,
	place: number,
	loud: number,
	notes: Note[],
): Part => ({
	by,
	place,
	loud,
	room: 50,
	notes,
});
/** The key of a step of the scale, the first being that at home. */
const keysOf = (home: number, scale: Scale) => {
	const own = scales[scale];
	return (step: number) =>
		home +
		12 * Math.floor(step / own.length) +
		own[((step % own.length) + own.length) % own.length]!;
};
/** Struck one after the other, from the lowest up. */
const spread = (
	at: number,
	length: number,
	keys: readonly number[],
	velocity: number,
): Note[] => keys.map((key, i) => [at + 0.045 * i, length, key, velocity]);

function opening({ by, answer, under, low = 0, ...own }: Theme): Part[] {
	const key = keysOf(own.home[0], own.scale[0]);
	const [from, to] = LETTERS;
	const chord = homewards[own.scale[0]].at(-1)!;
	const notes = own.theme.map(([at, step], i, all): Note => {
		const next = all[i + 1]?.[0] ?? 1.15;
		const long = Math.max(0.22, (next - at) * (to - from) * 1.25);
		return [
			from + at * (to - from),
			long,
			key(step + low),
			56 + (i % 3 ? 0 : 6),
		];
	});
	const over = own.theme.at(-1)![1];
	return [
		part(by, 44, 80, [
			...notes,
			[NAMES + 0.02, 2.4, key(top(chord, over, own.scale[0]) + low), 64],
		]),
		part(answer, 84, 76, [
			...spread(
				NAMES,
				2.9,
				chord.map((it) => key(it)),
				60,
			),
			[NAMES + 0.75, 0.9, key(chord[1]!), 42],
			[NAMES + 1.15, 1.8, key(chord[2]!), 44],
		]),
		part("strings", 66, 42, [
			[0.1, 1.75, key(chord[2]!) - 12, 34],
			...spread(NAMES - 0.15, 3, [key(0), key(chord[2]!)], 44),
		]),
		part(under, 60, 74, [[NAMES, 2.4, key(0) - 12, 64]]),
		...struck(own),
	];
}
/** The step of a chord that lies next to another one. */
function top(chord: readonly number[], to: number, scale: Scale) {
	const many = scales[scale].length;
	const all = [0, 1, 2].flatMap((up) => chord.map((it) => it + up * many));
	return all.toSorted((a, b) => Math.abs(a - to) - Math.abs(b - to))[0]!;
}
const struck = ({ strikes = [] }: Pick<Theme, "strikes">): Part[] =>
	strikes.map(({ by, at, key, loud = 90 }) =>
		part(
			by,
			64,
			loud,
			at.map((second) => [second, 0.8, key, 84]),
		),
	);

function closing({ by, answer, under, low = 0, ...own }: Theme): Part[] {
	const scale = own.scale[1];
	const key = keysOf(own.home[1], scale);
	const [first, second, home] = homewards[scale];
	// (Of a run, one hears where it begins and where it gets to.)
	const theme =
		own.theme.length > 6
			? own.theme.filter((_, i, all) => i % 2 === 0 || i === all.length - 1)
			: own.theme;
	const slow = 3.7;
	const asks = theme.map(([at, step], i): Note => {
		const next = theme[i + 1]?.[0] ?? 1.3;
		return [0.5 + at * slow, (next - at) * slow * 1.05, key(step + low), 52];
	});
	const over = theme.at(-1)![1];
	return [
		part(by, 44, 78, [
			...asks,
			[7.42, 3.4, key(top(home!, over, scale) + low), 50],
		]),
		part(answer, 84, 74, [
			...spread(
				0.1,
				2.2,
				home!.map((it) => key(it)),
				48,
			),
			...spread(
				2.4,
				2.1,
				home!.map((it) => key(it)),
				40,
			),
			...spread(
				4.6,
				1.3,
				first!.map((it) => key(it)),
				48,
			),
			...spread(
				6,
				1.3,
				second!.map((it) => key(it)),
				48,
			),
			...spread(
				7.4,
				4,
				[...home!, home![0]! + scales[scale].length].map((it) => key(it)),
				52,
			),
			[8.9, 2.6, key(home![2]!), 36],
		]),
		part("strings", 66, 46, [
			[0.05, 4.5, key(0), 40],
			[0.05, 4.5, key(home![2]!), 34],
			...first!.slice(0, 2).map((it): Note => [4.55, 1.45, key(it), 40]),
			...second!.slice(0, 2).map((it): Note => [5.95, 1.45, key(it), 40]),
			...home!.map((it): Note => [7.35, 4.4, key(it), 42]),
		]),
		part(under, 60, 74, [
			[0.1, 2.6, key(0) - 12, 52],
			[4.6, 1.3, key(first![0]!) - 12, 50],
			[6, 1.3, key(second![0]!) - 12, 50],
			[7.4, 4, key(0) - 12, 56],
		]),
	];
}

const heard = {
	"music-title": {
		means: "BGM「題名」",
		what: "A short theme as the title is written",
		long: LONG.title,
		// (Nobody speaks meanwhile.)
		loud: -23,
	},
	"music-end": {
		means: "BGM「終わり」",
		what: "The theme of the title once more, slowly, and home",
		long: LONG.end,
		loud: -26,
	},
} as const;

/** The score of a work, with what is heard of its title and its end, if it has them and there is a theme for it. */
export function withTitle(name: string, score: Score): Score {
	const theme = themes[name];
	if (!theme) return score;
	const written = () => {
		const { scenes, ends }: Pick<Work, "scenes" | "ends"> = JSON.parse(
			readFileSync(join(root, score.work), "utf8"),
		);
		const at = scenes.findIndex((it) => it.as === "title");
		return { title: scenes[at], next: scenes[at + 1], ends };
	};
	let sounds: Score["sounds"] | undefined;
	let own: Score["heard"] | undefined;
	const { title: called, work, out } = score;
	return {
		title: called,
		work,
		out,
		// (Both are made only when somebody asks for them: a script that is being written stops no other. See `taleScore`.)
		get sounds() {
			if (sounds) return sounds;
			const { title, ends } = written();
			sounds = {
				...score.sounds,
				...Object.fromEntries(
					Object.entries(heard)
						.filter(([it]) => (it === "music-title" ? title : ends))
						.map(([it, { means, what, long, loud }]) => [
							it,
							{
								...music(
									means,
									`${what}, for ${theme.by}, ${theme.answer} and strings, no vocals`,
									long,
									60,
								),
								loud,
							},
						]),
				),
			};
			return sounds;
		},
		get heard() {
			if (own) return own;
			const { title, next, ends } = written();
			const before = score.heard;
			const like = next && before.scenes[next.id];
			own = {
				...before,
				scenes: {
					...(title && {
						// One is there already where the work begins.
						[title.id]: {
							around: [],
							...like,
							music: ["music-title-1"],
						},
					}),
					...before.scenes,
				},
				...(ends && { closing: "music-end-1" }),
			};
			return own;
		},
	};
}

if (import.meta.main) {
	const [studio, ...names] = process.argv.slice(2);
	if (!studio)
		throw new Error("Expected the directory of csound-studio, and the works");
	const { played } = await import(resolve(studio, "src/run.ts"));
	const { finished } = await import(resolve(studio, "src/finish.ts"));
	const make = async (name: string) => {
		const theme = themes[name];
		if (!theme) throw new Error(`there is no theme for ${name}`);
		const to = join(root, "scripts/play/tales", name);
		await mkdir(to, { recursive: true });
		const told: string[] = [];
		for (const [it, { long, loud }] of Object.entries(heard)) {
			const parts = it === "music-title" ? opening(theme) : closing(theme);
			const raw = join(to, `.${it}-${process.pid}.wav`);
			try {
				await played({ parts, seconds: long, bpm: 60, take: 1 }, raw);
				const own = await finished(raw, join(to, `${it}-1.mp3`), {
					seconds: long,
					loud: { all: loud + 6 },
					ends: it === "music-title" ? 0.7 : 2,
				});
				told.push(`${it} ${JSON.stringify(own)}`);
			} finally {
				await rm(raw, { force: true });
			}
		}
		console.log(name, told.join(" "));
	};
	const all = names.length ? names : Object.keys(themes);
	// (Four at a time.)
	while (all.length) await Promise.all(all.splice(0, 4).map(make));
}
