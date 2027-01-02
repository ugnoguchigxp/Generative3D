/**
 * The notes of the models (../catalog, docs/catalog.md): what the code knows of a model, and whether its note is as it has to be.
 *   bun scripts/notes.ts                      what is wrong with any note, and how many models have none yet
 *   bun scripts/notes.ts --missing            and which those are, those first that most scripts have
 *   bun scripts/notes.ts <name>...            what is known of each, what is wrong with its note, and how long its example takes
 *   bun scripts/notes.ts <name> --draft       begins its note: its form, what the code knows, and an example that runs
 *   bun scripts/notes.ts <name> --look        a script that shows it from all sides (it comes by itself while there is no note yet)
 *   bun scripts/notes.ts <name> --each=<value>    one that shows all there is to choose there, one after the other; of a number both ends
 *   bun scripts/notes.ts <name> --there       one where works most often have it (or a room), from nearer and nearer
 *   bun scripts/notes.ts <name> --claims      a list of all that its note says, to be filled in with the pictures that show it
 *   bun scripts/notes.ts <name> --words=<a>,<b>   which of these words find its note
 *   bun scripts/notes.ts --find="<word> <word>"   what there is by these words, all of them: in notes, in what the code says of a model, in docs
 *   bun scripts/notes.ts <script.json>...     an example that was changed to try something: its faults and its seconds
 *   bun scripts/notes.ts --draw <script.json>...   draws several of them in one turn, without --at: much sooner than one by one
 *   bun scripts/notes.ts --examples=out|in    all examples that are scripts to files, and from there back into their notes: to change them all alike
 * The scripts and the examples go to verification-reports/notes (not kept by git), to be drawn from there.
 */
import { existsSync, renameSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { root } from "./film/build";
import { claimed } from "./notes/claims";
import { draftOf } from "./notes/draft";
import { draw, drawnOf } from "./notes/draw";
import {
	isFilm,
	keep,
	momentsOf,
	putBack,
	takenOut,
	takenTo,
	tried,
} from "./notes/example";
import { faultsOf, hintsOf } from "./notes/faults";
import {
	draftedOf,
	factsOf,
	finishedOf,
	foundBy,
	kinds,
	known,
	like,
	namedIn,
	noted,
	noteOf,
	hasScript,
	propOf,
	read,
	unnamed,
	usedIn,
	wordsIn,
} from "./notes/known";
import { lookAt, lookThere, unseen } from "./notes/look";
import { waysTaken } from "./notes/ways";

/** The seconds of the film of an example that is no script at which there is something else to be seen. */
const FILMED = [0, 2, 3.9, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5];
const say = (lines: readonly string[]) => console.log(lines.join("\n"));

/** Of a script: its faults, or its seconds and the command that draws it; `brief`: of what a hand opens only how it is in the end. */
async function shown(file: string, brief = false, own = false, of?: string) {
	const { faults, events, beats } = await tried(
		await Bun.file(resolve(root, file)).json(),
	);
	if (faults.length) {
		say(faults.map((it) => `✗ ${it}`));
		return false;
	}
	const long = events.filter((it) => it.to > it.from);
	const times = momentsOf(events, brief);
	const drawn = drawnOf(file, of);
	say([
		...long
			.filter((it) => it.does !== "wait")
			.map(
				(it) =>
					`  ${it.from.toFixed(1)}〜${it.to.toFixed(1)}秒（${(it.to - it.from).toFixed(1)}秒） ${it.id} ${it.does}`,
			),
		drawn
			? `もう描いてある: ${drawn}/contact-*.webp`
			: `描く: bun scripts/notes.ts --draw ${file}`,
		`秒を選んで描く: bun run film contact ${file} --at ${times.join(",")}`,
		...(own
			? [
					"絵を開き、拍ごとに見えた物を書き出す（切れる、隠れる、壁や床だけ、真っ暗、裏側、なら例の shot を直す）:",
					...beats.map(
						(it) =>
							`  ${it.id} ${it.from.toFixed(1)}〜${it.to.toFixed(1)}秒: ${it.shows.join("、") || "舞台"} は、どう見えたか`,
					),
				]
			: []),
	]);
	return true;
}
async function looked(
	name: string,
	value?: string,
	there = false,
): Promise<boolean> {
	if (!factsOf(name).length) return told(name);
	const look = there ? lookThere(name) : lookAt(name, value);
	if (!look && !hasScript(name) && existsSync(join(root, noteOf(name))))
		return told(name);
	if (!look) {
		console.log(
			!hasScript(name)
				? "見本: 説明文にコード例を書いて `bun scripts/notes.ts <名前>` を動かすと、まわりから撮る映像ができます"
				: value
					? `見本: 並べられる値ではありません: ${value}`
					: "見本: 自動では作れません。舞台の備え付けは、上に出た舞台の --look で見ます",
		);
		return !value;
	}
	const file = `${takenTo(name)}-${value ?? (there ? "there" : "look")}.json`;
	const text = JSON.stringify(look, null, "\t");
	await keep(file, text);
	const more = value || there ? [] : unseen(name, look);
	say([
		"見本:",
		...(more.length
			? [`△ 見本に出ないこと: ${more.join(" ")}。説明文の例で撮って確かめます`]
			: []),
	]);
	return shown(file, value !== undefined, false, name);
}
async function drafted(name: string) {
	if (!factsOf(name).length) return told(name);
	const path = noteOf(name);
	if (existsSync(join(root, path))) {
		console.log(`✗ 説明文がもうあります: ${path}`);
		return false;
	}
	await Bun.write(join(root, draftedOf(name)), draftOf(name));
	console.log(
		`下書き: ${draftedOf(name)}。〔〕を、絵で見たことに置き換える。間違いが無くなると、名前が ${path} に変わる`,
	);
	return true;
}
async function proved(name: string) {
	if (!existsSync(join(root, noteOf(name)))) {
		console.log(`✗ 説明文がまだありません: ${noteOf(name)}`);
		return false;
	}
	const { path, all, open } = await claimed(name);
	say([
		...open,
		open.length
			? `${path} の「裏:」に、絵か台本の場所（verification-reports/…）と秒、見えた物を書く。裏の取れない文は、説明文から消す。残り ${open.length}／${all}`
			: `${all} の文すべてに裏があります: ${path}`,
	]);
	return !open.length;
}
function worded(name: string, words: string) {
	if (!existsSync(join(root, noteOf(name)))) {
		console.log(`✗ 説明文がまだありません: ${noteOf(name)}`);
		return false;
	}
	const all = wordsIn(name, words.split(/[,、]/).filter(Boolean));
	const of = (is: boolean) =>
		all.filter((it) => it.found === is).map((it) => it.word);
	say([
		`当たる: ${of(true).join("、") || "無い"}`,
		`当たらない: ${of(false).join("、") || "無い"}`,
	]);
	return true;
}
async function told(name: string): Promise<boolean> {
	const facts = factsOf(propOf(name) ?? name);
	if (!facts.length) {
		say([
			`✗ ${name} がありません。近い名前: ${like(name).join(" ") || "無い"}`,
			...foundBy(name.split("/").at(-1)!).slice(0, 12),
		]);
		return false;
	}
	say([`# ${propOf(name) ?? name}`, ...facts]);
	const own = propOf(name) ?? name;
	if (!existsSync(join(root, noteOf(own)))) {
		console.log(`説明文: まだ無い。${noteOf(own)} に書く`);
		return looked(own);
	}
	const text = read(noteOf(own));
	const faults = await faultsOf(own, text);
	if (!faults.length && noteOf(own) === draftedOf(own))
		renameSync(join(root, draftedOf(own)), join(root, finishedOf(own)));
	const beside = namedIn(own, text);
	say([
		`説明文: ${noteOf(own)}　${faults.length ? "" : "形と例に間違いなし"}`,
		...faults.map((it) => `✗ ${it}`),
		...hintsOf(own, text).map((it) => `△ ${it}`),
		...(beside.length
			? ["名前を挙げた物（書いた選び分けと合うか、1つずつ比べる）:", ...beside]
			: []),
	]);
	if (hasScript(own) && !text.includes("```json"))
		return (await looked(own)) && !faults.length;
	if (hasScript(own)) {
		if (faults.length) return false;
		const { files, left } = await waysTaken(own, text);
		const undrawn = files.filter((it) => !drawnOf(it, own));
		const well = await shown(`${takenTo(own)}.json`, false, true);
		say([
			...(files.length + left.length
				? ["変え方（1つずつ絵を開き、崩れていないか、台詞と合うかを見る）:"]
				: []),
			...files
				.filter((it) => !undrawn.includes(it))
				.map((it) => `もう描いてある: ${drawnOf(it, own)}/contact-*.webp`),
			...(undrawn.length
				? [`描く: bun scripts/notes.ts --draw ${undrawn.join(" ")}`]
				: []),
			...left.map(
				(it) => `例に手で当てた台本を作って描く（道具では当てられない）: ${it}`,
			),
		]);
		return well;
	}
	const film = `${takenTo(own)}/main.json`;
	console.log(
		`描く: bun scripts/notes.ts --draw ${film}\n大きさ: bun run film inspect ${film} --at 0`,
	);
	return !faults.length;
}
/** Draws all of these scripts, and tells what is wrong with any. */
async function drawnAll(files: readonly string[]) {
	const wanted: { file: string; at: number[] }[] = [];
	let well = files.length > 0;
	for (const file of files) {
		const script = !isFilm(file);
		const { faults, events } = script
			? await tried(await Bun.file(resolve(root, file)).json())
			: { faults: [], events: [] };
		well &&= !faults.length;
		say(faults.map((it) => `✗ ${file}: ${it}`));
		if (!faults.length)
			wanted.push({ file, at: script ? momentsOf(events) : FILMED });
	}
	await draw(wanted, (file, folder, fault) => {
		well &&= !fault;
		console.log(fault ? `✗ ${file}: ${fault}` : `${file} → ${folder}/`);
	});
	return well;
}
/** All examples that are scripts, out of their notes or back into them. */
async function moved(back: boolean) {
	for (const name of noted()) {
		const text = read(noteOf(name));
		if (!hasScript(name) || !text.includes("```json")) continue;
		const file = `${takenTo(name)}.json`;
		if (back)
			await Bun.write(
				join(root, noteOf(name)),
				putBack(text, await Bun.file(join(root, file)).text()),
			);
		else await takenOut(name, text);
		console.log(back ? `${file} → ${noteOf(name)}` : file);
	}
	return true;
}
async function surveyed(missing: boolean) {
	const have = noted();
	let well = true;
	for (const name of have) {
		const text = read(noteOf(name));
		const faults = await faultsOf(name, text);
		well &&= !faults.length;
		for (const it of faults) console.log(`✗ ${name}: ${it}`);
		for (const it of hintsOf(name, text)) console.log(`△ ${name}: ${it}`);
	}
	const list = (
		title: string,
		all: readonly string[],
		none: readonly string[],
	) =>
		say([
			`${title}: ${all.length}点のうち、説明文があるのは${all.length - none.length}点`,
			...(missing ? [`  まだ無い物: ${none.join(" ") || "無い"}`] : []),
		]);
	for (const kind of kinds) {
		const all = Object.keys(known[kind]);
		const none = all
			.filter((it) => !have.includes(`${kind}/${it}`))
			.map((it) => [it, usedIn(kind, it).length] as const)
			.sort((a, b) => b[1] - a[1])
			.map(([it, times]) => (times ? `${it}（${times}）` : it));
		list(kind, all, none);
	}
	const things = unnamed();
	list(
		"台本から使えない things",
		things,
		things.filter((it) => !have.includes(it)),
	);
	return well;
}

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		missing: { type: "boolean", default: false },
		look: { type: "boolean", default: false },
		draft: { type: "boolean", default: false },
		claims: { type: "boolean", default: false },
		draw: { type: "boolean", default: false },
		there: { type: "boolean", default: false },
		each: { type: "string" },
		words: { type: "string" },
		find: { type: "string" },
		examples: { type: "string" },
	},
});
let well = true;
for (const name of values.draw ? [] : positionals) {
	const done = name.endsWith(".json")
		? shown(name)
		: values.draft
			? drafted(propOf(name) ?? name)
			: values.claims
				? proved(propOf(name) ?? name)
				: values.look || values.each || values.there
					? looked(propOf(name) ?? name, values.each, values.there)
					: values.words
						? worded(propOf(name) ?? name, values.words)
						: told(name);
	well = (await done) && well;
}
if (values.draw) well = await drawnAll(positionals);
else if (values.find) {
	const found = foundBy(values.find);
	say(found.length ? found : ["見つかりません"]);
} else if (values.examples) well = await moved(values.examples === "in");
else if (!positionals.length) well = await surveyed(values.missing);
process.exitCode = well ? 0 : 1;
