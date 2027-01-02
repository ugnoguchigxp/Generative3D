import { fileURLToPath } from "node:url";
import { lines } from "../scripts/atlantic/voices";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { expect, test } from "bun:test";
import { join } from "node:path";
import { validateBytes } from "gltf-validator";
import { planned } from "../src/algorithms/boat/ship";
import { shaped } from "../src/algorithms/boat/shaped";
import { readPart } from "../scripts/film/json/source";
import type {
	Assets,
	Main,
	Rooms,
	Script,
	Ships,
	Shots,
	Steps,
	Timing,
	Track,
} from "../scripts/atlantic/parts";

const { cuts, shots, shotAt } = await readPart<Shots>(
	"works/atlantic/shots.json",
);
const { footsteps } = await readPart<Steps>("works/atlantic/steps.json");
const { soundtrack } = await readPart<Track>("works/atlantic/track.json");
const { assets, shared, household, cableRadius } = await readPart<Assets>(
	"works/atlantic/assets.json",
);
const { telegraphRoom } = await readPart<Rooms>("works/atlantic/rooms.json");
const { planOf, ships } = await readPart<Ships>("works/atlantic/ships.json");
const { default: film } = await readPart<Main>("works/atlantic/main.json");
const { credit, script } = await readPart<Script>("works/atlantic/script.json");
const { action, at, beats, chapters, cue, salvage, subtitle, telegram } =
	await readPart<Timing>("works/atlantic/timing.json");

test.each(Object.entries(assets))(
	"%s has a Blender original and a valid GLB no larger than 20,000 bytes",
	async (name, url) => {
		const blend = Bun.file(
			join(import.meta.dir, "../scripts/atlantic", name + ".blend"),
		);
		expect(blend.size).toBeGreaterThan(0);
		const bytes = await Bun.file(url).bytes();
		expect(bytes.length).toBeLessThanOrEqual(20_000);
		expect((await validateBytes(bytes)).issues).toMatchObject({
			numErrors: 0,
			numWarnings: 0,
		});
	},
);
test.each(Object.entries({ ...shared, ...household }))(
	"%s uses an existing common model directly, within 20,000 bytes",
	async (name, url) => {
		expect(fileURLToPath(url)).toStartWith(join(import.meta.dir, "../src/"));
		const bytes = await Bun.file(url).bytes();
		expect(bytes.length).toBeLessThanOrEqual(20_000);
		expect((await validateBytes(bytes)).issues).toMatchObject({
			numErrors: 0,
			numWarnings: 0,
		});
		for (const path of [
			`works/atlantic/${name}.glb`,
			`scripts/atlantic/${name}.blend`,
		])
			expect(await Bun.file(join(import.meta.dir, "..", path)).exists()).toBe(
				false,
			);
	},
);
test.each(ships)(
	"%s uses the shared steamer, with both working paddles and no local hull",
	async (name) => {
		const plan = planOf(name);
		const eastern = name === "eastern";
		expect(plan.asked.kind).toBe(eastern ? "cable-steamer" : "steamer");
		if (eastern) {
			expect(plan).toEqual(planned({ kind: "cable-steamer" }, 1865));
			expect(plan.asked.long).toBe(211);
			expect(plan.asked.wide).toBe(25);
			expect(plan.ocean!.masts).toHaveLength(6);
			expect(plan.ocean!.cable!.tanks).toHaveLength(3);
		}
		expect(plan.told).toEqual([]);
		expect(plan.stacks).toHaveLength(name === "eastern" ? 4 : 2);
		const parts = shaped(plan);
		expect(parts.filter((p) => p.axis).map((p) => p.id)).toEqual([
			"paddle--1",
			"paddle-1",
			...(eastern ? ["screw-0"] : []),
		]);
		for (const id of ["hull", "deck", "upper", "bridge", "rig", "deckwork"])
			expect(
				parts.find((p) => p.id === id)?.surface.index.length,
			).toBeGreaterThan(0);
		for (const path of [
			`works/atlantic/${name}.glb`,
			`scripts/atlantic/${name}.blend`,
		])
			expect(await Bun.file(join(import.meta.dir, "..", path)).exists()).toBe(
				false,
			);
	},
);
test.each(["shore", "ship"] as const)(
	"%s has a generated, enclosed telegraph room with a clear view of the water",
	(site) => {
		const { plan, pieces, over } = telegraphRoom(site);
		expect(plan.told).toEqual([]);
		expect(over([0, 0])).toBeCloseTo(site === "shore" ? 3.12 : 2.58);
		const windows = plan.walls
			.flatMap((w) => w.openings)
			.filter((o) => o.is === "window");
		expect(windows).toHaveLength(site === "shore" ? 1 : 2);
		for (const w of windows) {
			expect(w.head).toBe(site === "shore" ? "flat" : "round");
			expect(w.kind).toBe(site === "shore" ? "sash" : "fixed");
			if (site === "ship") expect(w.wide).toEqual(w.high);
		}
		expect(
			pieces.filter((p) => p.role === "clear" && p.name === "window-pane"),
		).toHaveLength(windows.length);
		for (const part of [
			"floor",
			"wall",
			"ceiling",
			"beams",
			"door-leaf",
			"window-frame",
		])
			expect(
				pieces.some((p) => p.name === part && p.shape.index.length > 0),
			).toBe(true);
	},
);
test("the cable on deck and on shore has the narrated diameter, rounded to centimetres", () => {
	expect(2 * cableRadius).toBeCloseTo(0.027, 5);
	expect(Math.round(200 * cableRadius)).toBe(3);
});
test("the storyboard runs without gaps, leaving its source note out of the narration", () => {
	expect(ships).toEqual(["eastern", "medway", "albany"]);
	expect(
		new Set([
			...Object.keys(assets),
			...Object.keys(shared),
			...Object.keys(household),
			...ships,
		]).size,
	).toBe(17);
	expect(Object.keys(assets)).toHaveLength(9);
	expect(Object.keys(shared)).toEqual(["stone", "bookcase"]);
	expect(Object.keys(household)).toEqual(["desk", "papers", "reel"]);
	expect(script).toHaveLength(13);
	expect(new Set(beats.map((b) => b.view)).size).toBe(beats.length);
	expect(beats.filter((b) => b.text)).toHaveLength(135);
	let frame = 0;
	for (const beat of beats) {
		expect(beat.start * film.fps).toBe(frame);
		expect(at(beat.start).view).toBe(beat.view);
		frame = beat.end * film.fps;
		expect(at((frame - 1) / film.fps).view).toBe(beat.view);
	}
	expect(frame).toBe(film.duration * film.fps);
	expect(cue("running").end).toBe(cue("part").start);
	expect(cue("title").start).toBe(0);
	expect(cue("title").end).toBe(5);
	expect(cue("title").end).toBe(cue("running").start);
	expect(cue("end").end).toBe(cue("credit").start);
	expect(credit).toContain("フィールドの日記");
	expect(beats.slice(-3).map((b) => [b.view, b.text, b.end - b.start])).toEqual(
		[
			["credit", "", 6],
			["hold", "", 4],
			["fade", "", 2],
		],
	);
});
test("the entire screenplay, including the authors of telegrams, is in the film", async () => {
	const draft = await Bun.file(
		join(import.meta.dir, "../works/atlantic/screenplay.md"),
	).text();
	const sections = draft.split(/^## /m).slice(1);
	expect(script.map((scene): string => scene.name)).toEqual(
		sections.map((s) => s.split("\n")[0]!.split("　")[1]!),
	);
	const read = sections.flatMap((s) =>
		s.split("\n").flatMap((l) => {
			const m = /^(?:\*\*(.+?)\*\*)?「(.+)」$/.exec(l);
			return m ? [[m[1] ?? "", m[2]!]] : [];
		}),
	);
	expect(beats.filter((b) => b.text).map((b) => [b.role, b.text])).toEqual(
		read,
	);
	expect(draft).toContain(credit);
	expect(cue("end").text).toBe("よかった。");
});
test("the two questions at sea and the route home leave time to think", () => {
	for (const [ask, pause, answer, seconds] of [
		["question", "wait", "route", 4],
		["why", "think", "break", 4],
		["trace", "pause", "right", 5],
	] as const) {
		expect(cue(pause).text).toBe("");
		expect(cue(ask).end).toBe(cue(pause).start);
		expect(cue(answer).start - cue(ask).end).toBe(seconds);
	}
});
test("the repairs are a single shot and the sailor sees the stone before we cut to the engineer", () => {
	expect(shots.filter((s) => s.view === "mend").map((s) => s.angle)).toEqual([
		"bench",
	]);
	expect(cue("again").end - cue("again").start).toBe(1.5);
	expect(shotAt(cue("rock").speech!.start).angle).toBe("insert");
	expect(shotAt(cue("move").start - 1 / film.fps).angle).toBe("stoneFace");
	expect(shotAt(cue("move").start).angle).toBe("deadpan");
});
test("the east support takes the weight before the centre lifts. The west breaks before surfacing", () => {
	const during = (v: Parameters<typeof cue>[0]) => salvage(cue(v).end);
	const lift = cue("both");
	const progress = (p: number) =>
		salvage(lift.start + p * (lift.end - lift.start));
	expect(progress(0.4)).toMatchObject({ support: 1, middle: 0, west: 0 });
	expect(progress(0.69)).toMatchObject({ support: 1, middle: 1, west: 0 });
	expect(during("think")).toMatchObject({
		support: 1,
		middle: 1,
		west: 1,
		split: 0,
		up: 0,
	});
	expect(during("break")).toMatchObject({ support: 1, split: 1, up: 0 });
	expect(during("lighter").centerY).toBeGreaterThan(315);
	expect(during("rise").centerY).toBeLessThan(315);
	expect(during("rise").rightY).toBe(progress(0.4).rightY);
	expect(cue("saw").start).toBe(cue("rise").end);
	expect(cue("saw").end).toBeLessThan(cue("call").start);
	expect(cue("call").end).toBeLessThan(cue("glint").start);
	expect(cue("glint").end).toBe(cue("words").start);
	expect(cue("words").end).toBeLessThan(cue("land").start);
});
test("every subtitle uses its own measured take and keeps a second between scenes", async () => {
	const rows = beats.filter((b) => b.speech);
	expect(rows.map((b) => b.view)).toEqual(lines.map((l) => l.id));
	expect(rows.at(-1)?.view).toBe("end");
	expect(new Set(rows.map((b) => b.speech!.take.url.href)).size).toBe(
		rows.length,
	);
	for (const [i, b] of rows.entries()) {
		const { start, take } = b.speech!;
		const { file, text } = lines[i]!;
		expect(fileURLToPath(take.url)).toBe(file);
		expect(b.text).toBe(text);
		expect(start).toBeGreaterThanOrEqual(b.start);
		expect(start + take.seconds).toBeLessThanOrEqual(b.end);
		const full = secondsOfMp3(await Bun.file(take.url).bytes())!;
		expect(take.seconds).toBeGreaterThan(b.text.length < 7 ? 0.12 : 1);
		expect(take.seconds + take.offset).toBeLessThanOrEqual(full + 1e-6);
		const previous = rows[i - 1];
		if (!previous) continue;
		const prior = previous.speech!;
		const gap = start - (prior.start + prior.take.seconds);
		expect(gap).toBeGreaterThanOrEqual(b.scene === previous.scene ? 0 : 1);
		if (b.view === "short") {
			expect(previous.view).toBe("why");
			expect(gap).toBeGreaterThanOrEqual(6.5);
			expect(gap).toBeLessThanOrEqual(7.25);
		} else expect(gap).toBeLessThanOrEqual(b.view === "right" ? 6 : 5);
	}
});
test("the underwater break and the cut on deck each have their own explanation", () => {
	const split = cue("break");
	const saw = cue("saw");
	const first = split.start + (split.end - split.start) * action.break;
	const second = saw.start + (saw.end - saw.start) * action.cut;
	expect(shotAt(first).angle).toBe("insert");
	expect(salvage(cue("short").speech!.start).split).toBe(1);
	expect(cue("lighter").text).toContain("半分");
	expect(shotAt(second).angle).toBe("insert");
	expect(saw.text).toContain("のこぎり");
	expect(saw.speech!.start).toBeLessThan(second);
	expect(cue("test").text).toContain("アイルランド");
	expect(cue("test").end).toBe(cue("call").start);
});
test("short captions follow the recorded sentences without skipping or repeating words", () => {
	for (const beat of beats) {
		const parts: string[] = [];
		for (
			let frame = beat.start * film.fps;
			frame < beat.end * film.fps;
			frame++
		) {
			const text = subtitle(at(frame / film.fps));
			if (text && text !== parts.at(-1)) parts.push(text);
		}
		expect(parts.join("")).toBe(beat.text.replaceAll("　", ""));
		if (beat.view === "both") {
			expect(parts).toHaveLength(3);
			for (const [i, second] of [0.6, 4.1, 8.7].entries())
				expect(subtitle(at(beat.speech!.start + second))).toBe(parts[i]!);
		}
	}
});
test("both hooks reach the cable on the sound of contact and only then lift it", () => {
	const { start, end } = cue("both");
	const sample = (p: number) => salvage(start + (end - start) * p);
	expect(sample(action.buoy).support).toBeCloseTo(1);
	expect(sample(action.buoy).moving).toBeCloseTo(0);
	for (const [contact, drop, lift] of [
		[action.centerHook, "centerDrop", "middle"],
		[action.leftHook, "leftDrop", "west"],
	] as const) {
		expect(sample(contact - 0.03)[drop]).toBeGreaterThan(0);
		expect(sample(contact - 0.03)[drop]).toBeLessThan(1);
		expect(sample(contact)[drop]).toBeCloseTo(1);
		expect(sample(contact)[lift]).toBeCloseTo(0);
		expect(sample(contact + 0.04)[lift]).toBeGreaterThan(0);
	}
});
test("the telegram waits at the ship, then turns in Ireland and crosses the bay before reaching home", () => {
	expect(telegram(cue("pause").end)).toEqual({
		east: 0,
		north: 0,
		ocean: 0,
		bay: 0,
		land: 0,
	});
	expect(telegram(cue("back").start + 1)).toEqual({
		east: 1,
		north: 1,
		ocean: 0,
		bay: 0,
		land: 0,
	});
	expect(telegram(cue("ashore").start)).toMatchObject({
		ocean: 1,
		bay: 0,
		land: 0,
	});
	expect(telegram(cue("ashore").end)).toMatchObject({ bay: 1, land: 1 });
});
test("the route via Ireland checks the July line and the bay before tracing the telegram", () => {
	expect(cue("long").text).toContain("七月");
	expect(cue("gulfAsk").text).toContain("湾");
	expect(cue("message").text).toMatch(/大西洋.*湾/);
	expect(cue("right").text).toContain("アイルランド");
	expect(cue("back").text).toContain("七月");
	expect(cue("ashore").text).toContain("湾");
});
test("each chapter has music, with optical reception and the source note left quiet", async () => {
	const { voices, score, effects } = soundtrack();
	expect(voices).toHaveLength(135);
	expect(score).toHaveLength(13);
	expect(new Set(effects.map((e) => e.url.href)).size).toBe(12);
	const end = cue("credit").start;
	for (const [i, chapter] of chapters.entries()) {
		const clip = score[i]!;
		expect(clip.start).toBe(chapter.start);
		expect(clip.duration).toBe(Math.min(end, chapter.end) - chapter.start);
		expect(secondsOfMp3(await Bun.file(clip.url).bytes())).toBeGreaterThan(
			chapter.end - chapter.start,
		);
	}
	for (const clip of effects) {
		const length = secondsOfMp3(await Bun.file(clip.url).bytes())!;
		const used = clip.duration ?? length;
		expect(length).toBeGreaterThan(0);
		expect(used).toBeLessThanOrEqual(length + 0.00001);
		const to = clip.start + used / (clip.rate ?? 1);
		expect(to).toBeLessThan(end);
		expect(
			to <= cue("listen").start || clip.start >= cue("message").start,
		).toBe(true);
	}
	const keys = effects.filter((e) => e.url.pathname.endsWith("/key.mp3"));
	for (const [view, pulses] of [
		["code", 3],
		["call", 5],
	] as const) {
		const { start, end } = cue(view);
		expect(keys.filter((e) => e.start >= start && e.start < end)).toHaveLength(
			2 * pulses,
		);
	}
	expect(cue("fix").speech!.start - cue("fix").start).toBe(2);
	expect(cue("glint").start - cue("listen").start).toBe(2);
	expect(cue("words").start - cue("glint").start).toBe(2);
});

test("the cut list survives a seek and holds both predictions and the first light in one framing", () => {
	let frame = 0;
	for (const section of shots) {
		expect(section.start * film.fps).toBe(frame);
		expect(shotAt(section.start)).toBe(section);
		expect(section.end).toBeGreaterThan(section.start);
		frame = section.end * film.fps;
		expect(Number.isInteger(frame)).toBeTrue();
		expect(shotAt((frame - 1) / film.fps)).toBe(section);
	}
	expect(frame).toBe(film.duration * film.fps);
	expect(cuts.length).toBeGreaterThanOrEqual(100);
	for (const v of ["wait", "think", "glint", "pause"] as const) {
		const b = cue(v);
		expect(cuts.some((s) => s.start >= b.start && s.start < b.end)).toBeFalse();
	}
	for (const [view, names] of [
		["lost", ["disbelief"]],
		["link", ["insert", "bareWheel"]],
		["slip", ["insert", "lost"]],
		["laying", ["boots", "follow", "insert"]],
		["second", ["consult", "reverse", "insert"]],
		["dial", ["beach", "watchRoom", "overDesk", "insert"]],
		["call", ["send", "finger", "watchSide", "eyes"]],
		["words", ["answer", "insert", "received"]],
	] as const)
		expect(shots.filter((s) => s.view === view).map((s) => s.angle)).toEqual([
			...names,
		]);
	const roles = lines.filter((l) => l.who !== "語り");
	expect(roles).toHaveLength(26);
	expect(new Set(lines.map((l) => l.voice.voice)).size).toBe(4);
	for (const role of roles)
		expect(role.voice.voice).not.toBe(lines[0]!.voice.voice);
});
test("contact sounds follow the walk and the cabin key before the cut to the watchman", () => {
	const { effects } = soundtrack();
	const steps = effects.filter((e) => /step[12]\.mp3$/.test(e.url.pathname));
	const start = cue("laying").start;
	expect(
		steps
			.filter((s) => s.start >= start && s.start < cue("laying").end)
			.map((s) => s.start),
	).toEqual(
		footsteps.boots
			.filter(([t]) => start + t < cue("laying").end)
			.map(([t]) => start + t),
	);
	const marks = effects.filter(
		(e) =>
			e.url.pathname.endsWith("/key.mp3") &&
			e.start >= cue("call").start &&
			e.start < cue("call").end,
	);
	expect(marks).toHaveLength(10);
	for (const hit of marks)
		expect(["send", "finger"]).toContain(shotAt(hit.start).angle);
});
