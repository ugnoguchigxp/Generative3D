/**
 * Has LARM make the sounds, the music and the voices for a work, and has it played with them.
 *   bun scripts/sound.ts <script.json>       has any script said, from choosing the voices to a page that plays it
 *   bun scripts/sound.ts <work>              makes what is not there yet, and updates the theater
 *   bun scripts/sound.ts <work> <name>...    makes these sounds anew, and the rest as above
 * ./sound/scores.ts has the works; what is asked for a work and where it is heard is in its score beside that. A script
 * that has none is heard with its voices, and with the kept sounds that it names itself (./sound/score-of.ts).
 * LARM makes one thing at a time, whoever asks (./sound/neighbour.ts), and one program at a time is at a work.
 * ./sound/missing.ts tells what any work still lacks, and ./sound/fill.ts has it made.
 * The theater plays the work; the cue sheet has every sound by itself (of a script without a score, every line),
 * as LARM made it. What has been said now
 * is heard back at the end, and told where that is not what is written.
 * LARM_API_TOKEN lets one into LARM; where that is, LARM_BASE_URL says, or the Eumenes beside this (./sound/neighbour.ts).
 * ffmpeg cuts the sounds. What LARM made is part of the work and goes beside its script, where git keeps it
 * (scripts/play/tales/<work>/); the theater data and the cuts can be made again, and go to verification-reports (not
 * kept by git). Recordings that the work has no more use for are put there as well, into `unused`.
 */
import { mkdirSync } from "node:fs";
import { copyFile, rename, utimes } from "node:fs/promises";
import { basename, join } from "node:path";
import { stepsIn, trackOf, type Clip, type Track } from "../src/player";
import type { Work } from "../src/play";
import { known } from "../src/play/registered";
import { publishClips, publishTale } from "./play/theater";
import { registered } from "./play/registered";
import { cut, cutSung, cutVoice, keepVoice } from "./sound/cut";
import { differs } from "./sound/hearing";
import { trackFor } from "./sound/kept";
import { larmHere } from "./sound/neighbour";
import { tellReads } from "./sound/reads";
import {
	clipOf,
	clipsIn,
	eventOf,
	recordingsOf,
	saidIn,
	type Sound,
	takesOf,
} from "./sound/score";
import { scoreOf } from "./sound/score-of";
import { scores } from "./sound/scores";
import { voices } from "./sound/shelf";
import { turn } from "./workshop";

const [asked = "", ...anew] = process.argv.slice(2);
// (Until the end of this program. Before anything is read: whoever is at it now may still change what is there.)
await turn(`sound-${basename(asked, ".json")}`, 1, undefined, () =>
	console.log("somebody else is at this work: waiting"),
);
const {
	title,
	work: file,
	out: folder,
	sounds,
	heard,
	script,
	chosen = [],
} = await scoreOf(asked);
for (const name of anew)
	if (!Object.hasOwn(sounds, name)) throw new Error(`no such sound: ${name}`);

const root = join(import.meta.dir, "..");
const out = join(root, folder);
const recordings = recordingsOf({ work: file, out: folder });
const kept = join(root, recordings);
for (const each of [join(kept, "voices"), join(out, "clips")])
	mkdirSync(each, { recursive: true });
const work: Work = script ?? (await Bun.file(join(root, file)).json());
// (Before anything is asked of LARM: a sound may be meant for something that is not there.)
const deeds = heard.deeds.map((it) => ({
	...it,
	event: eventOf(work, it.event),
}));

const takes = Object.entries(sounds).flatMap(([name, sound]) =>
	takesOf(name, sound).map((own, i) => ({
		name: own,
		file: join(kept, `${own}.mp3`),
		sound,
		take: i + 1,
		anew: anew.includes(name),
	})),
);
const said = saidIn(work, heard).map((it) => ({
	...it,
	file: join(kept, "voices", `${it.name}.mp3`),
}));
// Different subtitles can have the same reading. Record once, then cut once per pace and pitch.
const recordingsNeeded = new Map(said.map((it) => [it.file, it]));
const clipsNeeded = new Map(said.map((it) => [it.clip, it]));

/** All that says what a take comes out as. */
const wordsFor = (
	{ task, prompt, seconds, bpm, lyrics, language }: Sound,
	take: number,
) => JSON.stringify([task, prompt, seconds, bpm, lyrics, language, take]);
/** What the takes among the recordings of a work were made of, by their names. (Its score may ask for something else by now.) */
const wordsIn = (folder: string) => join(root, folder, "asked.json");
async function askedIn(folder: string): Promise<Record<string, string>> {
	const file = Bun.file(wordsIn(folder));
	return (await file.exists()) ? file.json() : {};
}
/** The file of the same take that another work has asked for in the same words. */
async function madeAlready(words: string) {
	for (const score of Object.values(scores)) {
		const other = recordingsOf(score);
		for (const [name, own] of Object.entries(await askedIn(other))) {
			const file = join(root, other, `${name}.mp3`);
			if (own === words && (await Bun.file(file).exists())) return file;
		}
	}
	return undefined;
}
/** One after the other: LARM has other work to do as well. Tells what has been said now. */
async function makeMissing(): Promise<typeof said> {
	const isThere = (file: string) => Bun.file(file).exists();
	const missing = [];
	for (const it of takes)
		if (it.anew || !(await isThere(it.file))) missing.push(it);
	const unsaid = [];
	for (const it of recordingsNeeded.values())
		if (!(await isThere(it.file))) unsaid.push(it);
	if (!missing.length && !unsaid.length) return [];

	const larm = await larmHere();
	const timed = async (name: string, make: () => Promise<Uint8Array>) => {
		const began = performance.now();
		const bytes = await make();
		console.log(
			`${name}: ${(bytes.length / 1000).toFixed(0)} KB in ${((performance.now() - began) / 1000).toFixed(1)} s`,
		);
		return bytes;
	};
	// (The voices first: how long they are says how long the music has to be.)
	if (unsaid.length) {
		const usual = await larm.speaker();
		for (const [i, { read, voice: own, file }] of unsaid.entries()) {
			const { voice, model = usual } = own;
			const nth = `${i + 1}/${unsaid.length}`;
			const said = await timed(`${nth} ${voice}「${read}」`, () =>
				larm.say(read, { model, voice }),
			);
			await keepVoice(said, file);
		}
	}
	const words = await askedIn(recordings);
	for (const { name, file, sound, take, anew } of missing) {
		const own = wordsFor(sound, take);
		const same = anew ? undefined : await madeAlready(own);
		const make = async () =>
			(await larm.make({ ...sound, seed: 1000 + take })).bytes;
		if (same) await copyFile(same, file);
		else await Bun.write(file, await timed(name, make));
		words[name] = own;
		await Bun.write(
			wordsIn(recordings),
			`${JSON.stringify(words, null, "\t")}\n`,
		);
	}
	return unsaid;
}

/** Has LARM listen to what it has said, for whoever has no time to listen to all of it. */
async function hearBack(lines: typeof said) {
	const larm = await larmHere();
	let other = 0;
	for (const { text, voice, file } of lines) {
		const told = differs(text, await larm.hear(await Bun.file(file).bytes()));
		if (told === undefined) continue;
		other++;
		console.log(`≠ ${voice.voice}「${text}」\n    → ${told}`);
	}
	console.log(
		`${lines.length} heard back, ${other} of them written otherwise (often but in other signs)`,
	);
}

/** Puts aside what was recorded for lines and sounds that the work no longer has, so that git does not gather them. */
async function putAside() {
	const used = new Set([...takes, ...said].map(({ file }) => file));
	const aside = join(out, "unused");
	// (Bun's Glob finds nothing by `{,voices/}*.mp3`.)
	const all = ["*.mp3", "voices/*.mp3"].flatMap((it) => [
		...new Bun.Glob(it).scanSync(kept),
	]);
	for (const each of all) {
		const file = join(kept, each);
		if (used.has(file)) continue;
		mkdirSync(aside, { recursive: true });
		const there = join(aside, basename(file));
		await rename(file, there);
		// (As new as anything made now: the cleaning leaves it alone for a day.)
		await utimes(there, new Date(), new Date());
		console.log(`not used any more: ${each}`);
	}
}

async function heardWith(): Promise<Track> {
	const { voices: _, readings: _read, sung = {}, ...rest } = heard;
	const named = clipsIn(heard);
	const songs = Object.entries(sung).map(([text, it]) => ({
		...it,
		text,
		name: `${it.clip}-from-${it.from}`,
	}));
	const cutTo = (name: string) => join(out, "clips", `${name}.mp3`);
	const clips = await Promise.all<[string, Clip]>([
		...takes
			.filter(({ name }) => named.has(name))
			.map(async ({ name, file, sound }): Promise<[string, Clip]> => [
				name,
				{
					...(await cut(file, sound, cutTo(name))),
					...(sound.alone && { alone: true as const }),
				},
			]),
		...songs.map(async ({ name, clip, ...part }): Promise<[string, Clip]> => {
			const { file, sound } = takes.find((it) => it.name === clip)!;
			const own = await cutSung(file, sound, part, cutTo(name));
			return [name, { ...own, ...(sound.alone && { alone: true as const }) }];
		}),
		...Array.from(
			clipsNeeded.values(),
			async ({ clip, file, voice }): Promise<[string, Clip]> => [
				clip,
				await cutVoice(file, voice, cutTo(clip)),
			],
		),
	]);
	const all = Object.fromEntries(clips);
	if (script) return (await trackFor(script, root, async (it) => all[it]))!;
	const { steps, wet } = heard;
	// (A work that names its sounds itself says it in more words than a score has. One may name but its voices.)
	const own = trackOf(
		work,
		registered,
		{ clips: all, steps, wet },
		({ name, pace, high, read }) => {
			const clip = clipOf(read, {
				...known(voices, name, "voice"),
				pace,
				high,
			});
			return { name: clip, clip: all[clip]! };
		},
	);
	if (own && (own.deeds.length || Object.keys(own.scenes).length)) return own;
	return {
		...rest,
		steps: stepsIn(work, steps),
		deeds,
		clips: all,
		voices: [
			...said.flatMap(({ who, text, clip, events }) =>
				events.map((event) => ({ event, ...(who && { who }), text, clip })),
			),
			...songs.map(({ text, name }) => ({ text, clip: name })),
		],
	};
}

async function listening() {
	const named = new Map(work.cast.map(({ id, name }) => [id, name || id]));
	const all = [
		...takes.map(({ file, sound, take }) => ({
			file,
			called: `${sound.means}${sound.takes > 1 ? ` ${take}` : ""}`,
		})),
		// (Of a script that is only said, there is nothing else.)
		...(script ? said : []).map(({ file, who, text }) => ({
			file,
			called: `${who ? named.get(who) : "語り"}「${text}」`,
		})),
	];
	return publishClips(
		root,
		basename(out),
		`${title}の${script ? "声" : "音の候補"}`,
		all,
	);
}

for (const { id, name, voice } of chosen)
	console.log(`${id ? name || id : "(who tells)"}: ${voices[voice]!.label}`);
const now = await makeMissing();
const track = await heardWith();
const episode = await publishTale(root, out, work, track);
console.log(episode.url);
console.log(await listening());
await putAside();
if (now.length) {
	await hearBack(now);
	// (The page is there, and good, even if python3 lacks something here.)
	await tellReads(said, new Set(now.map(({ file }) => file))).catch(
		(why: unknown) =>
			console.log(`nobody has told how they are read: ${String(why)}`),
	);
}
