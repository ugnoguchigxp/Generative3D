import { expect, test } from "bun:test";
import { join } from "node:path";
import { cues, work } from "../scripts/film/vinland/music";
import { lines as clips } from "../scripts/film/vinland/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { readPart } from "../scripts/film/json/source";
import type {
	Episode,
	Main,
	Script,
	Timing,
} from "../scripts/film/vinland/parts";

const { default: film } = await readPart<Main>("works/vinland/main.json");
const { episode } = await readPart<Episode>("works/vinland/episode.json");
const { script, plan } = await readPart<Script>("works/vinland/script.json");
const { lead, duration, lines, moment, caption } = await readPart<Timing>(
	"works/vinland/timing.json",
);

test("第4稿の105行を声にし、聞こえる順に字幕と復習欄を出す", async () => {
	const md = await Bun.file(join(work, "screenplay.md")).text();
	const read = Array.from(
		md.matchAll(/^(?:\*\*(.+?)\*\*)?「(.+?)」$/gm),
		(m) => [m[1] ?? "語り", m[2]],
	);
	expect(read).toHaveLength(105);
	expect(read).toEqual(script.map((l) => [l.who, l.text]));
	expect(read).toEqual(clips.map((l) => [l.who, l.text]));
	expect(clips.find((l) => l.id === "v59")?.read).toEndWith("ぶどうのみもさ！");
	expect(clips.find((l) => l.id === "v61")?.read).toContain("つるもみも");
	const paths = new Set(clips.map((l) => l.file));
	expect(paths.size).toBe(103);
	for (const path of paths)
		expect(secondsOfMp3(await Bun.file(path).bytes())).toBeGreaterThan(0.25);
	expect(lines).toHaveLength(105);
	expect(episode.revealOnCue).toBe(true);
	expect(episode.scenes).toHaveLength(11);
	let last = -1,
		scene = -1;
	for (const v of lines) {
		expect(v.take, v.id).toBeDefined();
		expect(v.take!.levels.length).toBeGreaterThan(4);
		expect(v.take!.shapes.length).toBeGreaterThan(4);
		expect(v.take!.marks.length).toBe(
			v.text.split(/(?<=[。！？])/u).length - 1,
		);
		const at = v.at + lead,
			end = at + v.seconds;
		expect(moment(at).line?.id).toBe(v.id);
		expect(moment(end).line).toBeUndefined();
		expect(at - last, v.id).toBeGreaterThanOrEqual(
			moment(at).part === scene ? 0.2 : 1,
		);
		scene = moment(at).part;
		expect(end, v.id).toBeLessThanOrEqual(episode.scenes[scene]!.to);
		last = end;
	}
	const rows = episode.scenes.flatMap((s) => s.lines);
	expect(rows.map((v) => v.text).join("")).toBe(
		script.map((v) => v.text).join(""),
	);
	for (const { from, to, text } of rows) {
		expect(to).toBeGreaterThan(from);
		expect(caption(moment(from))).toBe(text);
		expect(caption(moment(to - 0.001))).toBe(text);
	}
});
test("題の5秒の後に全172カットを正順でも逆順でも同じ時刻に出す", async () => {
	expect(film.duration).toBe(875);
	expect(film.fps).toBe(24);
	expect(plan.length).toBe(172);
	expect(episode.scenes.at(-1)!.to).toBe(duration);
	const rows = await Bun.file(join(work, "shots.md")).text();
	const cells = Array.from(
		rows.matchAll(/^\| (\d{3}) \| \d\d:\d\d \| (\d+) \| (\d+) \| (\d+)°/gm),
	);
	expect(cells.length).toBe(172);
	for (const m of cells.reverse()) {
		const from = lead + Number(m[2]) / 24,
			to = lead + Number(m[3]) / 24,
			i = Number(m[1]);
		expect(moment(from).i).toBe(i);
		expect(moment(to - 1 / 24).i).toBe(i);
		expect(Number(m[4])).toBe(moment(from).fov);
		if (i > 1) expect(moment(from - 1 / 24).i).toBe(i - 1);
	}
});
test("港、木、岩、最後の帆に、観客が先に見つける時間を残す", () => {
	const voice = (n: number) => lines[n - 1]!;
	const end = (n: number) => voice(n).at + voice(n).seconds;
	expect(voice(11).at - end(10)).toBeGreaterThanOrEqual(3);
	expect(voice(74).at - end(73)).toBeGreaterThanOrEqual(3);
	expect(voice(79).at - end(78)).toBeGreaterThanOrEqual(3);
	expect(end(89)).toBeLessThanOrEqual(740);
	expect(voice(90).at).toBeGreaterThanOrEqual(749);
	for (let i = 740 * 24; i < 748 * 24; i++)
		expect(caption(moment(lead + i / 24))).toBe("");
	expect(voice(105).at).toBeGreaterThanOrEqual(855.5);
	expect(863 - end(105)).toBeGreaterThanOrEqual(4);
	expect(cues.some(([, a, b]) => a < 746 && b > 740)).toBe(false);
	expect(cues.some(([, a, b]) => a < 870 && b > 845)).toBe(false);
});
test("劇伴は各曲の終わりまで収め、戸口の一人分の足音に重ねない", async () => {
	for (const [name, from, to] of cues) {
		expect(
			secondsOfMp3(await Bun.file(join(work, "music", name + ".mp3")).bytes()),
		).toBeCloseTo(to - from, 2);
		expect(from >= 465 || to <= 443).toBe(true);
	}
});
