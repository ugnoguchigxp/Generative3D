import { expect, test } from "bun:test";
import { Box3, type Group, Mesh, Vector3 } from "three";
import type { Episode } from "../film/episode";
import { readPart } from "../scripts/film/json/source";
import type { SpokenLine } from "../scripts/film/lines";
import type { Sounding } from "../scripts/film/mix";
import { rocket } from "../src/algorithms/rocket";
import {
	controlRocket,
	disposeRocket,
	drawRocket,
} from "../src/parts/rockets/three";

const work = "works/sixteenth-image/";
type Beat = {
	id: string;
	text: string;
	from: number;
	stop: number;
	to: number;
};
type Moment = {
	scene: number;
	b: Beat;
	t: number;
	local: number;
	ch: { lines: Beat[] };
};
const { beats, duration, cue, locate, plateNo } = await readPart<{
	beats: Beat[];
	duration: number;
	cue(id: string): Beat;
	locate(t: number): Moment;
	plateNo(at: Moment): number;
}>(work + "timing.json");

test("the player, subtitles and voice track follow the same sixteen scenes", async () => {
	const { episode } = await readPart<{ episode: Episode }>(
		work + "episode.json",
	);
	const { lines } = await readPart<{ lines: SpokenLine[] }>(
		work + "voices.json",
	);
	const { phrases } = await readPart<{
		phrases(b: Beat): { text: string; at: number }[];
	}>(work + "captions.json");
	expect(episode.scenes).toHaveLength(16);
	expect(episode.revealOnCue).toBe(true);
	const { announced } = await readPart<{
		announced: { lead: string; main: string; under: string };
	}>(work + "script.json");
	expect(announced).toEqual({
		lead: "十六枚目に、",
		main: "点がひとつ",
		under: "ハッブルとジェイムズ・ウェッブ",
	});
	expect(episode.title).toBe(announced.lead + announced.main);
	expect(episode.about).toBe("ハッブルとウェッブ");
	expect(episode.titleAt).toBe(2.6);
	expect(episode.scenes[0]!.from).toBe(0);
	expect(cue("1-1").from).toBe(6.5);
	expect(cue("1-4").stop).toBeLessThan(episode.scenes[0]!.to);
	expect(episode.scenes[1]!.from).toBe(965 / 24);
	expect(episode.scenes.at(-1)!.to).toBe(duration);
	expect(beats).toHaveLength(108);
	expect(episode.scenes.flatMap((s) => s.lines.map((l) => l.text))).toEqual(
		lines.map((l) => l.text),
	);
	for (const [i, b] of beats.entries()) {
		expect(lines[i]!.id).toBe(b.id);
		expect(b.text).toBe(lines[i]!.text);
		expect(b.from).toBeGreaterThanOrEqual(beats[i - 1]?.to ?? 0);
		expect(b.stop).toBeGreaterThan(b.from);
		expect(b.to).toBeGreaterThan(b.stop);
		expect(locate(b.from).b.id).toBe(b.id);
		const pieces = phrases(b);
		expect(pieces.map((p) => p.text).join("")).toBe(b.text);
		expect(pieces[0]!.at).toBe(b.from);
		for (const [j, p] of pieces.entries()) {
			expect(p.at, b.id).toBeGreaterThan(pieces[j - 1]?.at ?? -1);
			expect(p.at).toBeLessThan(b.stop);
		}
	}
	for (const [scene, line, answer] of [
		[13, 4, "二つ"],
		[14, 6, "四億"],
		[15, 9, "六個"],
	] as const) {
		const opening = episode.scenes[scene - 1]!.lines[line - 1]!.opening!;
		expect(opening.text).not.toContain(answer);
		expect(opening.until).toBeGreaterThan(cue(scene + "-" + line).from);
	}
});

test("the pictures stop at fifteen, show JD 1, rewind and end on the sixteenth", () => {
	const at = (t: number) => plateNo(locate(t));
	expect(at(0)).toBe(1);
	expect(at(5)).toBe(1);
	expect(at(cue("1-3").from - 1.9)).toBe(15);
	const answer = cue("1-4").from;
	expect([8, 5, 3, 2, 1.5, 0].map((d) => at(answer - d))).toEqual([
		16, 16, 17, 16, 15, 16,
	]);
	expect(at(cue("16-1").from)).toBe(16);
	expect(duration - cue("16-2").stop).toBeGreaterThanOrEqual(12);
	expect(duration - cue("16-2").stop).toBeLessThan(12 + 1 / 24);
});

test("both launches have a sustained interval without narration and synchronous sound", async () => {
	const score = await readPart<{
		beats: Beat[];
		sounds: Sounding[];
		duration: number;
	}>(work + "sound.json");
	expect(score.duration).toBe(duration);
	expect(score.beats).toEqual(beats);
	const themes = score.sounds.filter((s) => s.music);
	expect(themes[0]).toMatchObject({ at: 0, long: 5 });
	expect(themes.at(-1)).toMatchObject({
		at: cue("16-2").stop,
		long: 12,
		fades: [0.32, 2],
	});
	const launches = score.sounds.filter((s) =>
		s.file.pathname.endsWith("/launch.mp3"),
	);
	for (const scene of [3, 9]) {
		const { stop, to } = cue(scene + "-1");
		expect(to - stop).toBeGreaterThanOrEqual(28);
		expect(launches.filter((s) => Math.abs(s.at - stop) < 2)).toHaveLength(2);
	}
	for (const sound of score.sounds) {
		expect(sound.at).toBeGreaterThanOrEqual(0);
		expect(sound.at + (sound.long ?? 0)).toBeLessThan(duration);
		expect(await Bun.file(sound.file).exists()).toBe(true);
	}
});

test("the same redshift explains the filter break and the line out of range", async () => {
	const { factor } = await readPart<{ factor: number }>(work + "spectrum.json");
	expect(0.1216 * factor).toBeCloseTo(1.36, 2);
	expect(0.4364 * factor).toBeLessThan(5.3);
	expect(0.5008 * factor).toBeGreaterThan(5.3);
	expect(0.5008 * factor).toBeCloseTo(5.59, 2);
});

test("the shuttle arm supports Hubble while the first-generation blankets stall and resume independently", async () => {
	const { hardware } = await readPart<{ hardware(): unknown }>(
		work + "hardware.json",
	);
	const { roller } = await readPart<{
		roller(
			kit: unknown,
			scope: Group,
			control: ReturnType<typeof controlRocket>,
			shuttle: Group,
		): (
			left: number,
			right: number,
			hold: number,
			door: number,
			packed?: boolean,
		) => void;
	}>(work + "wings.json");
	const scope = drawRocket(rocket({ preset: "hubble", detail: 1 }));
	const shuttle = drawRocket(rocket({ preset: "shuttle", detail: 1 }));
	try {
		const pose = roller(hardware(), scope, controlRocket(scope), shuttle);
		const arm = scope.getObjectByName("orbiter-arm")!;
		const original = shuttle.getObjectByName("orbiter-arm")!;
		expect(arm).not.toBe(original);
		expect(arm.children.find((n) => n instanceof Mesh)!.geometry).toBe(
			original.children.find((n) => n instanceof Mesh)!.geometry,
		);
		const span = (side: string) => {
			const mast = scope.getObjectByName("hubble-solar-" + side)!;
			const bounds = new Box3();
			mast.traverseVisible((node) => {
				if (node.name === "blanket") bounds.expandByObject(node, true);
			});
			return bounds.getSize(new Vector3()).y;
		};
		pose(0, 0, 0, 0, true);
		expect(span("left")).toBe(0);
		pose(1, 0.42, 1, 8);
		const stalled = span("right");
		expect(arm.parent!.visible).toBe(true);
		expect(span("left")).toBeCloseTo(2 * (5.84 + 0.15), 4);
		expect(stalled).toBeCloseTo(2 * (5.84 * 0.42 + 0.15), 4);
		pose(1, 1, 0, 12);
		expect(arm.parent!.visible).toBe(false);
		expect(span("right")).toBeCloseTo(span("left"), 4);
		pose(1, 0.42, 1, 8);
		expect(span("right")).toBe(stalled);
	} finally {
		disposeRocket(scope);
		disposeRocket(shuttle);
	}
});
