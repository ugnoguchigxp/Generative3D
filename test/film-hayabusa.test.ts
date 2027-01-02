import { expect, test } from "bun:test";
import { Group, type Mesh, type PlaneGeometry, Vector3 } from "three";
import lengths from "../works/hayabusa/lengths.json" with { type: "json" };
import { lines } from "../scripts/film/hayabusa/voices";
import { score } from "../scripts/film/hayabusa/music";
import { secondsOfMp3 } from "../scripts/sound/mp3";
import { readPart } from "../scripts/film/json/source";
import type {
	Engine,
	EpisodePart,
	Main,
	Timing,
} from "../scripts/film/hayabusa/parts";

const { episode } = await readPart<EpisodePart>("works/hayabusa/episode.json");
const { default: film } = await readPart<Main>("works/hayabusa/main.json");
const { at, chapters, credit, cue, cues, duration, fps, moment } =
	await readPart<Timing>("works/hayabusa/timing.json");
const { reveal } = await readPart<Engine>("works/hayabusa/engine.json");

test("十字の傘の四辺に索が届き、着地した布は地面を突き抜けず本体の右に残る", async () => {
	type Surface = (u: number, v: number) => Vector3;
	const { cloth, drape, inflated, bridles } = await readPart<{
		cloth(
			group: Group,
			map: null,
			shape: Surface,
			landed: boolean,
		): Mesh<PlaneGeometry>;
		drape(): Surface;
		inflated: Surface;
		bridles: [number, number][][];
	}>("works/hayabusa/canopy.json");
	expect(bridles).toHaveLength(4);
	for (const landed of [false, true]) {
		const shape = landed ? drape() : inflated;
		const { geometry } = cloth(new Group(), null, shape, landed);
		const n = geometry.parameters.widthSegments;
		const positions = geometry.getAttribute("position");
		for (const side of bridles) {
			expect(side.length).toBeGreaterThan(1);
			for (const [u, v] of side) {
				expect(u === 0 || u === 1 || v === 0 || v === 1).toBe(true);
				const edge = new Vector3().fromBufferAttribute(
					positions,
					Math.round(v * n) * (n + 1) + Math.round(u * n),
				);
				expect(edge.distanceTo(shape(u, v))).toBeLessThan(0.00001);
			}
		}
		geometry.computeBoundingBox();
		const { min, max } = geometry.boundingBox!;
		if (landed) {
			expect(min.y).toBeGreaterThanOrEqual(0);
			expect(min.y).toBeLessThan(0.05);
			expect(min.x).toBeGreaterThan(1);
		} else {
			expect(min.x).toBeLessThan(-5);
			expect(max.x).toBeGreaterThan(5);
			expect(max.y).toBeGreaterThan(4);
		}
	}
});

test("全行の声があり、測った発声時間は音源の中に収まる", async () => {
	const measured: Record<string, number> = lengths;
	expect(Object.keys(measured)).toEqual(cues.map((b) => b.id));
	expect(new Set(lines.map((l) => l.key)).size).toBe(132);
	for (const { id, file } of lines) {
		const length = secondsOfMp3(await Bun.file(file).bytes());
		const take = cue(id);
		expect(measured[id]).toBeCloseTo(take.stop - take.start, 5);
		expect(length ?? 0).toBeGreaterThanOrEqual(measured[id]! - 0.001);
	}
});

test("はやぶさの第3稿と画面・収録の全行が一致し、出典は読まない", async () => {
	const script = await Bun.file(
		new URL("../works/hayabusa/screenplay.md", import.meta.url),
	).text();
	const words = [...script.matchAll(/^「(.+)」$/gm)].map((m) => m[1]!);
	expect(words).toHaveLength(133);
	expect(lines.map((l) => l.text)).toEqual(words);
	expect(episode.scenes.flatMap((s) => s.lines.map((l) => l.text))).toEqual(
		words,
	);
	expect(script).toContain(credit);
	expect(words).not.toContain(credit);
	expect(lines.find((l) => l.id === "1-2")!.file).toBe(
		lines.find((l) => l.id === "12-14")!.file,
	);
	expect(lines.find((l) => l.id === "2-11")!.read).toContain("くになかひとし");
	expect(lines.find((l) => l.id === "8-15")!.read).toContain(
		"じゅういちがつじゅうににち",
	);
});

test("一つの時計で12場を送る。場の間は1秒以上、終わりは出典だけを10秒", () => {
	expect(film.duration).toBe(episode.scenes.at(-1)!.to);
	expect(film.fps).toBe(24);
	expect(chapters).toHaveLength(12);
	let end = 0,
		previous = 0,
		scene = 0;
	for (const c of chapters) {
		expect(c.from).toBe(end);
		end = c.to;
	}
	for (const b of cues) {
		expect(b.start * fps).toBeCloseTo(Math.round(b.start * fps), 6);
		expect(b.start - previous).toBeGreaterThanOrEqual(
			scene === b.scene ? 0 : 1,
		);
		expect(moment(b.start).id).toBe(b.id);
		expect(moment(b.end - 1 / fps).id).toBe(b.id);
		expect(b.stop).toBeLessThan(b.end);
		previous = b.stop;
		scene = b.scene;
	}
	expect(end).toBe(duration);
	expect(at("1-1")).toBe(5);
	expect(cue("12-15").end).toBeCloseTo(duration - 10, 6);
});

test("共通画面の台詞一覧に、故障と受信の答えが先に出ない", () => {
	expect(episode.revealOnCue).toBe(true);
	for (const id of ["5-6", "5-9", "12-1"]) {
		const answer = cue(id);
		const scene = episode.scenes[answer.scene - 1]!;
		const line = scene.lines[answer.line - 1]!;
		expect(line.text).toBe(answer.text);
		expect(line.from).toBe(answer.start);
	}
	expect(episode.scenes.at(-1)!.from).toBe(at("12-1"));
});

test("故障の予想、選択、回路をたどる間を保つ", () => {
	const wait = (id: string) => cue(id).end - cue(id).stop;
	expect(wait("5-4")).toBeGreaterThanOrEqual(6);
	expect(wait("5-5")).toBeGreaterThanOrEqual(2);
	expect(wait("5-8")).toBeGreaterThanOrEqual(4);
	expect(wait("6-7")).toBeGreaterThanOrEqual(3);
	expect(reveal(cue("5-5").stop - 1 / fps)).toEqual({
		top: false,
		bottom: false,
		left: false,
		right: false,
	});
	expect(reveal(at("5-6"))).toEqual({
		top: true,
		bottom: false,
		left: false,
		right: false,
	});
	expect(reveal(at("5-9") - 1 / fps)).toEqual({
		top: true,
		bottom: true,
		left: false,
		right: false,
	});
	expect(reveal(at("5-9")).right).toBe(true);
	expect(reveal(at("5-9")).left).toBe(false);
	expect(reveal(at("5-10")).left).toBe(true);
});
test("再突入とビーコンを待つ間は音楽と語りを切り、最後の引きは八秒", () => {
	for (const [id, n] of [
		["11-5", 7],
		["11-11", 5],
		["12-14", 8],
	] as const) {
		const { stop, end } = cue(id);
		expect(end - stop).toBeGreaterThanOrEqual(n);
		if (id !== "12-14")
			expect(score.some(([, , a, b]) => a < end && b > stop)).toBe(false);
	}
	for (const [, , a, b] of score) {
		expect(a).toBeLessThan(b);
		expect(b).toBeLessThanOrEqual(duration - 10);
	}
});
