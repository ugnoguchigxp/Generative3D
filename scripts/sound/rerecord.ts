/**
 * Preview the readings chosen by the writer. Apply that exact change and run the usual recording and checks.
 *   bun scripts/sound/rerecord.ts <work> '<changes>'                 the lines that would change
 *   bun scripts/sound/rerecord.ts <work> '<changes>' --try           has them said beside the work, and compares
 *   bun scripts/sound/rerecord.ts <work> '<changes>' --apply <key>   puts them into the work, with what was tried
 */
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { form, type Work } from "../../src/play";
import { readOut } from "../../src/player/reading";
import { repositoryRoot } from "../root";
import { keepVoice } from "./cut";
import { larmHere } from "./neighbour";
import { doubtsOf } from "./reads";
import { recordingsOf, saidIn, takesOf, type Heard } from "./score";

const entries = z.record(z.string().min(1), z.string().trim().min(1));
const corrections = z.strictObject({
	dictionary: entries.optional(),
	lines: entries.optional(),
});

/** Resolve both versions as the recorder will, including older scores and repeated subtitles. */
export function revisedReadings(
	original: Work,
	heard: Heard,
	changes: unknown,
) {
	const { dictionary = {}, lines = {} } = corrections.parse(changes);
	const work = structuredClone(original);
	const words = Object.keys(dictionary);
	if (words.length)
		work.sound = {
			...work.sound,
			dictionary: { ...work.sound?.dictionary, ...dictionary },
		};
	const pending = new Map(Object.entries(lines));
	for (const scene of work.scenes)
		for (const beat of scene.beats)
			for (const event of beat.events) {
				const read = pending.get(event.id);
				if (!read || (event.do !== "say" && event.do !== "narrate")) continue;
				event.voice = { ...event.voice, read };
				pending.delete(event.id);
			}
	if (pending.size)
		throw new Error(`台詞がありません。 ${[...pending.keys()].join(", ")}`);
	form.parse(work);
	const before = saidIn(original, heard);
	const byId = new Map(
		before.flatMap((it) => it.events.map((id) => [id, it] as const)),
	);
	for (const id of Object.keys(lines))
		if (!byId.has(id)) throw new Error(`${id} は読み上げの対象外です。`);
	const after = saidIn(work, heard);
	const changed = after.flatMap(({ events, text, read }) =>
		events.flatMap((id) => {
			const old = byId.get(id);
			if (!old) throw new Error(`${id} に元の録音がありません。`);
			byId.delete(id);
			return old.read === read ? [] : [{ id, text, before: old.read, read }];
		}),
	);
	if (byId.size) throw new Error("修正すると声が消える台詞があります。");
	// A typo or a word hidden inside a compound must not slip in with another correction.
	if (changed.length)
		for (const word of words) {
			if (original.sound?.dictionary?.[word] === dictionary[word]) continue;
			const others = { ...dictionary };
			delete others[word];
			const without = { ...original.sound?.dictionary, ...others };
			if (
				!changed.some(
					({ id, text, read }) =>
						!Object.hasOwn(lines, id) && readOut(text, without) !== read,
				)
			)
				throw new Error(`「${word}」で読みが変わる台詞がありません。`);
		}
	return { work, before, after, changed };
}

/** What was heard before and is heard now of one line, both held against how it is to be read now. */
export function compared(before: readonly string[], now: readonly string[]) {
	if (now.length) return "直っていない";
	return before.length ? "良くなった" : "前から指摘なし";
}

type Pair = { text: string; read: string; old: string; now: string };
/** Has the changed lines said, each once, and tells of each whether it is better. The work stays as it is. */
async function tried(
	pairs: readonly (Pair & { voice: { voice: string; model?: string } })[],
) {
	const larm = await larmHere();
	let usual: string | undefined;
	for (const { read, now, voice } of pairs) {
		if (existsSync(now)) continue;
		const model = voice.model ?? (usual ??= await larm.speaker());
		await keepVoice(await larm.say(read, { voice: voice.voice, model }), now);
	}
	const doubts = await doubtsOf(
		pairs.flatMap(({ read, old, now }) => [
			{ read, file: old },
			{ read, file: now },
		]),
	);
	for (const [i, { text, old, now }] of pairs.entries()) {
		const [was, is] = [doubts[2 * i]!, doubts[2 * i + 1]!];
		console.log(`${compared(was, is)}「${text}」`);
		// (It writes words, not sounds: what it takes for another word may be said unclearly, or be broken up wrongly.)
		for (const [when, told, file] of [
			["前", was, old],
			["後", is, now],
		] as const) {
			const words = await larm.hear(await Bun.file(file).bytes());
			console.log(
				`    ${when} ${told.join(" ") || "指摘なし"}\n       ${words}`,
			);
		}
	}
}

async function main() {
	const [name, json, apply, key, ...rest] = process.argv.slice(2);
	const trying = apply === "--try" && !key;
	if (
		!name ||
		!json ||
		(apply && !trying && (apply !== "--apply" || !key)) ||
		rest.length
	)
		throw new Error(
			"bun scripts/sound/rerecord.ts <作品か台本.json> '<修正のJSON>' [--try | --apply <照合番号>]",
		);
	const { scoreOf } = await import("./score-of");
	const score = await scoreOf(name);
	const source = readFileSync(score.work, "utf8");
	const { work, before, after, changed } = revisedReadings(
		JSON.parse(source),
		score.heard,
		JSON.parse(json),
	);
	if (!changed.length) {
		console.log("読みの変更はありません。台本も録音もそのままです。");
		return;
	}
	for (const line of changed) console.log(JSON.stringify(line));
	const stamp = Bun.hash(
		JSON.stringify([score.work, source, work, changed]),
	).toString(36);
	const dir = recordingsOf(score);
	const voice = (name: string) => join(dir, "voices", `${name}.mp3`);
	const trial = join(repositoryRoot(), score.out, "tried");
	const triedAs = (name: string) => join(trial, `${name}.mp3`);
	if (trying) {
		mkdirSync(trial, { recursive: true });
		const ids = new Set(changed.map(({ id }) => id));
		await tried(
			after.flatMap(({ name, text, read, voice: own, events }) => {
				const id = events.find((it) => ids.has(it));
				if (!id) return [];
				const old = before.find((it) => it.events.includes(id))!;
				const now = existsSync(voice(name)) ? voice(name) : triedAs(name);
				return [{ text, read, voice: own, old: voice(old.name), now }];
			}),
		);
		console.log(
			`作品はそのままです。良くなった語だけを残したJSONで、照合番号を取り直して適用してください。全部なら --apply ${stamp}`,
		);
		return;
	}
	if (!apply) {
		console.log(`変更予定は${changed.length}行です。 --apply ${stamp}`);
		return;
	}
	if (key !== stamp)
		throw new Error(
			"台本か修正内容が変わりました。変更予定を見直してください。",
		);

	// sound.ts also fills missing effects and music. A correction must not order those.
	const needed = [
		...before.map((it) => voice(it.name)),
		...Object.entries(score.sounds).flatMap(([id, sound]) =>
			takesOf(id, sound).map((take) => join(dir, `${take}.mp3`)),
		),
	];
	const missing = needed.find((file) => !existsSync(file));
	if (missing)
		throw new Error(`先に元の収録を完了してください。未収録 ${missing}`);
	const unsaid = after.filter(({ name }) => !existsSync(voice(name)));
	if (unsaid.some(({ name }) => !existsSync(triedAs(name)))) await larmHere();
	const formatted = Bun.spawnSync(
		[process.execPath, "fmt", "--stdin-filepath", score.work],
		{
			stdin: Buffer.from(JSON.stringify(work, null, "\t") + "\n"),
			stderr: "inherit",
		},
	);
	if (
		formatted.exitCode ||
		JSON.stringify(JSON.parse(formatted.stdout.toString())) !==
			JSON.stringify(work)
	)
		throw new Error("台本の整形に失敗しました。");
	if (source !== readFileSync(score.work, "utf8"))
		throw new Error("台本が変更されました。");
	writeFileSync(score.work, formatted.stdout);
	// (What was compared is what is kept: said once more it would come out differently.)
	for (const { name } of unsaid)
		if (existsSync(triedAs(name))) copyFileSync(triedAs(name), voice(name));
	for (const args of [
		["scripts/sound.ts", name],
		["scripts/sound/check.ts", name, "reads"],
	]) {
		console.log(`bun ${args.join(" ")}`);
		const status = await Bun.spawn([process.execPath, ...args], {
			stdio: ["ignore", "inherit", "inherit"],
		}).exited;
		if (status !== 0) {
			process.exitCode = status;
			return;
		}
	}
}

if (import.meta.main) await main();
