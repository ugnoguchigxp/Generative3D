import { expect, test } from "bun:test";
import { join } from "node:path";
import { validateBytes } from "gltf-validator";
import { acting } from "../src/acting/act";
import { footfallsOf } from "../src/acting/footfalls";
import { placed, player } from "./acting.fixture";
import { originals } from "../scripts/lost-day/originals";
import { lines } from "../scripts/lost-day/voices";
import roles from "../works/lost-day/cast.json";
import { readPart } from "../scripts/film/json/source";
import type {
	Acting,
	Cuts,
	EpisodePart,
	Main,
	Paths,
	Script,
	Steps,
	Timing,
	Track,
} from "../scripts/lost-day/parts";

const { keeper } = await readPart<Acting>("works/lost-day/acting.json");
const { cuts, cutAt } = await readPart<Cuts>("works/lost-day/cuts.json");
const { episode } = await readPart<EpisodePart>("works/lost-day/episode.json");
const { default: film } = await readPart<Main>("works/lost-day/main.json");
const { blocking, phase, outside, inside } = await readPart<Paths>(
	"works/lost-day/paths.json",
);
const { captain, nico, lia, credit } = await readPart<Script>(
	"works/lost-day/script.json",
);
const {
	at,
	beats,
	chapters,
	duration,
	fps,
	line,
	give,
	receive,
	put,
	reclaim,
	returnBook,
	race,
	period,
	finish,
	tally,
	passes,
	turn,
	on,
	off,
	say,
	said,
	location,
} = await readPart<Timing>("works/lost-day/timing.json");
const { soundtrack } = await readPart<Track>("works/lost-day/track.json");
const { steps } = await readPart<Steps>("works/lost-day/steps.json");

test.each(Object.entries(originals))(
	"%s has a Blender original and a valid GLB up to 20,000 bytes",
	async (name, url) => {
		const source = Bun.file(
			join(import.meta.dir, "../scripts/lost-day", name + ".blend"),
		);
		expect(await source.exists()).toBe(true);
		const glb = await Bun.file(url).bytes();
		expect(glb.length).toBeLessThanOrEqual(20_000);
		expect((await validateBytes(glb)).issues).toMatchObject({ numErrors: 0 });
	},
);

test("six scenes, continuous shots from the title through the silent source note", () => {
	expect(chapters).toHaveLength(6);
	expect(at(episode.titleAt).view).toBe("title");
	expect(beats[0]!.end).toBe(5);
	expect(film.duration).toBe(duration);
	let frame = 0;
	for (const c of cuts) {
		expect(c.from).toBe(frame);
		expect(c.to).toBeGreaterThan(frame);
		for (const k of [frame, c.to - 1]) {
			const b = at(k / fps);
			expect(b.view).toBe(c.view);
			expect(cutAt(b).lens).toBe(c.lens);
		}
		frame = c.to;
	}
	expect(frame).toBe(duration * fps);
	const note = beats.at(-1)!;
	expect(note.view).toBe("note");
	expect(note.speech).toBeUndefined();
	expect(note.end - note.start).toBeGreaterThanOrEqual(12);
	expect(credit).toContain("姉弟");
	expect(beats.at(-2)!.text).toBe("おかえり、ニコ。");
});

test("a single book passes through three actors' hands in the same shot", () => {
	expect(new Set(Object.values(roles).map((a) => a.seed)).size).toBe(3);
	expect(new Set(beats.filter((b) => b.speech).map((b) => b.voice))).toEqual(
		new Set([nico, lia, captain]),
	);
	for (const [t, from, to] of [
		[give, captain, nico],
		[receive, nico, lia],
		[reclaim, lia, nico],
		[returnBook, nico, lia],
	] as const) {
		expect(keeper(t - 0.01)).toBe(from);
		expect(keeper(t)).toBe(to);
		for (const dt of [-0.33, 0, 0.33])
			expect(cutAt(at(t + dt)).lens).toBe("pass");
	}
	expect(keeper(say("leave"))).toBe(nico);
	expect(keeper(say("stake"))).toBe(lia);
	expect(keeper(put - 0.01)).toBe(lia);
	expect(keeper(put)).toBeUndefined();
	expect(location(at(on))).toBe("tower");
	expect(cutAt(at(on)).lens).toBe("key");
	expect(on).toBeLessThan(say("lit"));
	expect(steps.some(([t, , run]) => run && location(at(t)) === "pier")).toBe(
		true,
	);
	expect(said("out")).toBeLessThan(off);
	expect(off).toBeLessThan(say("thanks"));
	expect(cutAt(at(off)).lens).toBe("key");
});

test("Nico keeps his knees clear of the pier and the footfalls follow his landings", () => {
	const runner = player(roles.nico);
	const act = acting(runner.built);
	const around = { ...runner.scene(0).around, groundAt: () => 0 };
	const { start, end } = line("sprint");
	const leg = blocking(at(start))[0]!.way!;
	expect(leg.run).toBe(true);
	const landings = footfallsOf(() => runner.built)(roles.nico)(
		leg.way,
		around.groundAt,
		"calm",
		"run",
	).filter((f) => !f.stood && f.second >= start && f.second < end);
	const sounds = steps.filter(([, , run]) => run);
	expect(sounds).toHaveLength(landings.length);
	for (const [i, { second, left }] of landings.entries()) {
		const [time, foot] = sounds[i]!;
		expect(time).toBeCloseTo(second, 4);
		expect(foot).toBe(left ? 0 : 1);
	}
	let airborne = 0;
	for (let frame = Math.round(start * fps); frame < end * fps; frame++) {
		const t = frame / fps;
		const mark = blocking(at(t))[0]!;
		const { gone, pace } = mark.step!;
		const pose = act(
			{
				at: mark.at,
				yaw: mark.yaw,
				walk: { way: leg.way, gone, pace, how: "run", mood: "calm" },
			},
			t,
			around,
		);
		if (!pose.down.left && !pose.down.right) airborne++;
		const { joint } = placed(runner, pose);
		expect(joint("hips").y, String(t)).toBeGreaterThan(
			0.8 * runner.built.stature.hips[1],
		);
		for (const side of ["left", "right"])
			expect(joint(side + "_knee").y, String(t)).toBeGreaterThan(
				0.4 * runner.built.leg,
			);
	}
	expect(airborne).toBeGreaterThan(0);
});

test("the rotating light physically catches the moving brother twice and the keeper three times", () => {
	function aligned(t: number, i: number) {
		const [x, z] = blocking(at(t))[i]!.at;
		expect(Math.hypot(x, z)).toBeCloseTo(i === 0 ? outside : inside, 3);
		expect(Math.cos(phase(t) - Math.atan2(z, -x))).toBeCloseTo(1, 5);
	}
	aligned(say("glint"), 0);
	aligned(say("wait") - 0.12, 1);
	aligned(race, 0);
	aligned(race, 1);
	for (const { time, who, n } of passes) {
		aligned(time, who === "nico" ? 0 : 1);
		expect(cutAt(at(time)).lens).toBe("high");
		expect(tally(time - 0.01, who)).toBe(n - 1);
		expect(tally(time, who)).toBe(n);
	}
	expect(phase(finish) - phase(race)).toBeCloseTo(turn * 3);
	for (const i of [0, 1]) {
		let last = phase(race);
		let crossings = 0;
		for (let k = 1; k <= Math.round((finish - race) * fps); k++) {
			const t = race + k / fps;
			const [x, z] = blocking(at(t))[i]!.at;
			const angle = phase(t) - Math.atan2(z, -x);
			if (Math.sin(last + 1e-8) < 0 && Math.sin(angle + 1e-8) >= 0) crossings++;
			last = angle;
		}
		expect(crossings).toBe(i ? 3 : 2);
	}
});

test("the take, voice, mouth and subtitle agree for every line", async () => {
	const spoken = beats.filter((b) => b.speech);
	expect(spoken).toHaveLength(62);
	expect(spoken).toHaveLength(lines.length);
	const { voices, bed } = soundtrack();
	expect(voices).toHaveLength(lines.length);
	for (const [i, b] of spoken.entries()) {
		const { start, take } = b.speech!;
		const row = lines[i]!;
		expect(b.voice).toBe(row.who);
		expect(b.text).toBe(row.text);
		expect(take.id).toBe(row.id);
		expect(take.url.pathname.endsWith("/" + row.key + ".mp3")).toBe(true);
		expect(Math.abs(take.seconds * 50 - take.levels.length)).toBeLessThan(1.01);
		expect(take.levels).toMatch(/[1-9a-z]/);
		expect(start).toBeGreaterThanOrEqual(b.start);
		expect(start + take.seconds).toBeLessThanOrEqual(b.end);
		const prev = spoken[i - 1];
		if (prev) {
			const p = prev.speech!;
			const gap = start - p.start - p.take.seconds;
			expect(gap).toBeGreaterThanOrEqual(prev.scene === b.scene ? 0 : 1);
			expect(gap).toBeLessThanOrEqual(5);
		}
	}
	for (const url of new Set([...voices, ...bed].map((c) => c.url)))
		expect(await Bun.file(url).exists()).toBe(true);
});

test("the test of the diary comes between refusing the watch and deciding to stay", () => {
	const turns = [
		say("watch"),
		say("refuse"),
		reclaim,
		say("leave"),
		say("wait"),
		say("glint"),
		returnBook,
		put,
		race,
		finish,
		say("keep"),
		off,
	];
	expect(turns).toEqual(turns.toSorted((a, b) => a - b));
	expect(finish - race).toBeCloseTo(3 * period);
	expect(finish - race).toBeLessThan(18);
	let longest = 0,
		above = 0;
	for (const c of cuts) {
		above = c.lens === "high" ? above + c.to - c.from : 0;
		longest = Math.max(above, longest);
	}
	expect(longest / fps).toBeLessThan(9);
	for (const time of [race + 0.5 * period, race + 2.4 * period])
		expect(cutAt(at(time)).lens).toBe("follow");
});
