/**
 * Has made what ./missing.ts finds missing, one after the other: a line is asked of LARM when the one before it has
 * come and is kept, whichever work it belongs to.
 *   bun scripts/sound/fill.ts [<work>...]            the voices, then the page of each tale, and what the checks tell of it
 *   bun scripts/sound/fill.ts [<work>...] --sounds   the sounds and the music of tales by LARM as well
 * Works go by the names that they have there. What is there says what has been done: stop it whenever you like, and the
 * next time it goes on from there. A script that is changed meanwhile is read anew, after the other works. A line that
 * cannot be said is told and left out; after two in a row nothing more is asked for. Most sounds and music are made with Csound (.claude/skills/theater-tale/sound.md): put them there first.
 * What the checks tell is kept as well, in checked.txt beside the page, for whoever comes for it later.
 * It ends with what is still missing, and exits with 1 if anything is.
 */
import { statSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { repositoryRoot } from "../root";
import { turn } from "../workshop";
import { keepVoice } from "./cut";
import { type Line, type Listed, faultOf, unsaid, works } from "./missing";
import { larmHere } from "./neighbour";

/** Lines that could not be said one after the other until nothing more is asked for: LARM is ill, not the line. */
const FAILS = 2;
export class Ill extends Error {}
/** Has these lines said and kept, each after the one before it, as long as they are `wanted`. How many are not there then. */
export async function sayAll(
	lines: readonly Pick<Line, "read" | "voice" | "file">[],
	say: (line: Pick<Line, "read" | "voice">) => Promise<Uint8Array>,
	wanted: () => boolean = () => true,
	keep: (said: Uint8Array, file: string) => Promise<void> = keepVoice,
): Promise<number> {
	let [failed, inRow] = [0, 0];
	for (const [i, line] of lines.entries()) {
		if (!wanted()) return failed + lines.length - i;
		// (Others may record as well, by programs that know nothing of this one.)
		if (!(await faultOf(line.file, line.read))) continue;
		const began = performance.now();
		const told = `${i + 1}/${lines.length} ${line.voice.voice}「${line.read}」`;
		try {
			await keep(await say(line), line.file);
			inRow = 0;
			console.log(
				`  ${told} ${((performance.now() - began) / 1000).toFixed(1)}秒`,
			);
		} catch (why) {
			failed++;
			console.log(`  ✗ ${told}\n    ${String(why)}`);
			if (++inRow === FAILS)
				throw new Ill(`${FAILS}行続けて作れないので、止める`);
		}
	}
	return failed;
}

const root = repositoryRoot();
const bun = (args: string[]) =>
	Bun.spawn([process.execPath, ...args], {
		cwd: root,
		stdio: ["ignore", "inherit", "inherit"],
	}).exited;

/** Runs the checks of a work side by side, and keeps what they tell. */
async function check({ name, checks }: Listed, out: string) {
	const told = await Promise.all(
		Object.entries(checks).map(async ([about, args]) => {
			const run = Bun.spawn([process.execPath, ...args], {
				cwd: root,
				stdio: ["ignore", "pipe", "pipe"],
			});
			const [said, wrong, code] = await Promise.all([
				new Response(run.stdout).text(),
				new Response(run.stderr).text(),
				run.exited,
			]);
			// (No ✓: how the sounds lie together is only measured, and is for a reader to judge.)
			return `## ${about}${code ? "　✗ 見る所がある" : ""}\n${said}${wrong}`;
		}),
	);
	const text = `${name}　${new Date().toLocaleString("ja-JP")}\n\n${told.join("\n")}`;
	const file = join(out, "checked.txt");
	await Bun.write(join(root, file), text);
	console.log(`${text}\n${name}：検証の結果は ${file}`);
}

/** Has all said that the work lacks, and then puts it together. Whether its script was changed before that. */
async function make(work: Listed, withSounds: boolean): Promise<boolean> {
	const { name, turn: kind, heard, page, left } = work;
	const leave = await turn(kind, 1, undefined, () =>
		console.log(`${name}：ほかのプログラムが作っているので、待つ`),
	);
	let said = 0;
	try {
		// (Read now, not when the works were listed: whoever was at it may have said some of them.)
		const { lines, script } = await heard();
		const gone = await unsaid(lines);
		said = gone.length;
		if (said) {
			console.log(`${name}：声 ${said}本`);
			for (const folder of new Set(gone.map(({ file }) => dirname(file))))
				await mkdir(folder, { recursive: true });
			const larm = await larmHere();
			let usual: string | undefined;
			const written = statSync(script).mtimeMs;
			const same = () => statSync(script).mtimeMs === written;
			const failed = await sayAll(
				gone,
				async ({ read, voice: { voice, model } }) =>
					larm.say(read, {
						voice,
						model: model ?? (usual ??= await larm.speaker()),
					}),
				same,
			);
			if (!same()) {
				console.log(`${name}：台本が変わったので、あとで読み直して続ける`);
				return true;
			}
			if (failed) return false;
		}
	} finally {
		leave();
	}
	const { sounds, out } = await heard();
	const faults = await Promise.all(sounds.map(({ file }) => faultOf(file)));
	const silent = faults.some(Boolean);
	// (Without them no page can be made, and ../sound.ts asks LARM for them.)
	const due = said ? !silent || withSounds : silent && withSounds;
	if (page ? due : said) {
		if (page && (await bun(page)))
			throw new Error("画面を作れない（理由は上）");
		await check(work, out);
	}
	if (said && left) console.log(`${name}：残る仕事は、${left}`);
	return false;
}

async function main() {
	const { values, positionals: names } = parseArgs({
		allowPositionals: true,
		options: { sounds: { type: "boolean" } },
	});
	let [changed, ill] = [false, false];
	for (const work of await works(names))
		try {
			if (await make(work, !!values.sounds)) changed = true;
		} catch (why) {
			console.log(`✗ ${work.name}：${String(why)}`);
			ill = why instanceof Ill;
			if (ill) break;
		}
	// (By a program of its own: this one has read the scripts as they were.)
	process.exitCode = await bun(
		changed && !ill
			? ["scripts/sound/fill.ts", ...process.argv.slice(2)]
			: ["scripts/sound/missing.ts", ...names],
	);
}

if (import.meta.main) await main();
